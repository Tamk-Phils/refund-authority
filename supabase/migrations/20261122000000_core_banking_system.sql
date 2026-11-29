-- Core Banking System Schema (All 23 Essential Tables + Supporting Tables)
-- Implements double-entry accounting, idempotency protection, RBAC, audit logging, and compliance.

-- ============================================================================
-- ENUMS
-- ============================================================================
CREATE TYPE public.banking_role AS ENUM (
  'super_admin',
  'bank_admin',
  'branch_manager',
  'teller',
  'loan_officer',
  'accountant',
  'auditor',
  'customer'
);

CREATE TYPE public.customer_classification AS ENUM ('individual', 'business', 'organization', 'vip');
CREATE TYPE public.customer_status AS ENUM ('pending', 'active', 'suspended', 'restricted', 'closed');
CREATE TYPE public.kyc_status AS ENUM ('not_submitted', 'pending', 'verified', 'rejected');
CREATE TYPE public.account_status AS ENUM ('pending', 'active', 'frozen', 'closed');
CREATE TYPE public.transaction_type AS ENUM (
  'deposit', 'withdrawal', 'transfer', 'bill_payment', 'loan_disbursement',
  'loan_repayment', 'card_purchase', 'fx_conversion', 'interest_credit', 'fee', 'reversal'
);
CREATE TYPE public.transaction_status AS ENUM ('pending', 'successful', 'failed', 'reversed', 'cancelled');
CREATE TYPE public.ledger_direction AS ENUM ('debit', 'credit');
CREATE TYPE public.card_type AS ENUM ('debit', 'credit', 'virtual');
CREATE TYPE public.card_status AS ENUM ('requested', 'issued', 'active', 'blocked_temp', 'blocked_perm', 'replaced', 'expired');
CREATE TYPE public.loan_status AS ENUM ('applied', 'under_review', 'approved', 'rejected', 'disbursed', 'active', 'overdue', 'restructured', 'closed');
CREATE TYPE public.alert_severity AS ENUM ('low', 'medium', 'high', 'critical');

-- ============================================================================
-- 1. ROLES & PERMISSIONS (Tables 4 & 5)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code public.banking_role NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  module TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.role_permissions (
  role_id UUID NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES public.permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);

-- ============================================================================
-- 2. BRANCHES (Table 17)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.branches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  city TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'US',
  phone TEXT,
  email TEXT,
  vault_cash_balance NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (vault_cash_balance >= 0),
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 3. USERS, CUSTOMERS, EMPLOYEES (Tables 1, 2, 3)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.banking_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  phone TEXT,
  role public.banking_role NOT NULL DEFAULT 'customer',
  two_factor_enabled BOOLEAN NOT NULL DEFAULT true,
  failed_login_attempts INT NOT NULL DEFAULT 0,
  locked_until TIMESTAMPTZ,
  password_expires_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.banking_users(id) ON DELETE CASCADE,
  customer_number TEXT NOT NULL UNIQUE,
  classification public.customer_classification NOT NULL DEFAULT 'individual',
  status public.customer_status NOT NULL DEFAULT 'active',
  kyc_status public.kyc_status NOT NULL DEFAULT 'pending',
  kyc_document_type TEXT,
  kyc_document_number TEXT,
  date_of_birth DATE,
  address TEXT,
  country TEXT DEFAULT 'US',
  cdd_risk_score INT NOT NULL DEFAULT 20 CHECK (cdd_risk_score BETWEEN 0 AND 100),
  branch_id UUID REFERENCES public.branches(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.employees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.banking_users(id) ON DELETE CASCADE,
  employee_number TEXT NOT NULL UNIQUE,
  branch_id UUID REFERENCES public.branches(id),
  department TEXT,
  title TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  hired_at DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 4. ACCOUNT TYPES & ACCOUNTS (Tables 6 & 7)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.account_types (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  min_balance NUMERIC(18,2) NOT NULL DEFAULT 0,
  interest_rate_apy NUMERIC(6,4) NOT NULL DEFAULT 0,
  daily_withdrawal_limit NUMERIC(18,2) NOT NULL DEFAULT 5000,
  monthly_fee NUMERIC(12,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_number TEXT NOT NULL UNIQUE,
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  joint_holder_customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
  account_type_id UUID NOT NULL REFERENCES public.account_types(id),
  branch_id UUID REFERENCES public.branches(id),
  currency CHAR(3) NOT NULL DEFAULT 'USD',
  current_balance NUMERIC(18,2) NOT NULL DEFAULT 0,
  available_balance NUMERIC(18,2) NOT NULL DEFAULT 0,
  minimum_balance NUMERIC(18,2) NOT NULL DEFAULT 0,
  daily_withdrawal_limit NUMERIC(18,2) NOT NULL DEFAULT 5000,
  daily_transfer_limit NUMERIC(18,2) NOT NULL DEFAULT 25000,
  status public.account_status NOT NULL DEFAULT 'active',
  opened_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  closed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 5. TRANSACTIONS & DOUBLE-ENTRY LEDGER (Tables 8 & 9)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference TEXT NOT NULL UNIQUE,
  idempotency_key TEXT UNIQUE,
  type public.transaction_type NOT NULL,
  status public.transaction_status NOT NULL DEFAULT 'pending',
  amount NUMERIC(18,2) NOT NULL CHECK (amount > 0),
  fee NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (fee >= 0),
  currency CHAR(3) NOT NULL DEFAULT 'USD',
  source_account_id UUID REFERENCES public.accounts(id),
  destination_account_id UUID REFERENCES public.accounts(id),
  branch_id UUID REFERENCES public.branches(id),
  channel TEXT NOT NULL DEFAULT 'web',
  description TEXT,
  initiated_by UUID REFERENCES public.banking_users(id),
  reversed_transaction_id UUID REFERENCES public.transactions(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  settled_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.ledger_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id UUID NOT NULL REFERENCES public.transactions(id) ON DELETE RESTRICT,
  account_id UUID REFERENCES public.accounts(id) ON DELETE RESTRICT,
  gl_account_code TEXT NOT NULL,
  direction public.ledger_direction NOT NULL,
  amount NUMERIC(18,2) NOT NULL CHECK (amount > 0),
  currency CHAR(3) NOT NULL DEFAULT 'USD',
  balance_after NUMERIC(18,2),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ledger_entries_tx ON public.ledger_entries(transaction_id);
CREATE INDEX IF NOT EXISTS idx_ledger_entries_acct ON public.ledger_entries(account_id);

-- ============================================================================
-- 6. DEPOSITS, WITHDRAWALS, TRANSFERS, BENEFICIARIES (Tables 10, 11, 12, 13)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.deposits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id UUID NOT NULL UNIQUE REFERENCES public.transactions(id),
  account_id UUID NOT NULL REFERENCES public.accounts(id),
  method TEXT NOT NULL CHECK (method IN ('cash', 'mobile_money', 'bank_transfer', 'cheque')),
  amount NUMERIC(18,2) NOT NULL CHECK (amount > 0),
  cheque_number TEXT,
  depositor_name TEXT,
  branch_id UUID REFERENCES public.branches(id),
  confirmed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.withdrawals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id UUID NOT NULL UNIQUE REFERENCES public.transactions(id),
  account_id UUID NOT NULL REFERENCES public.accounts(id),
  method TEXT NOT NULL CHECK (method IN ('cash', 'atm', 'mobile')),
  amount NUMERIC(18,2) NOT NULL CHECK (amount > 0),
  branch_id UUID REFERENCES public.branches(id),
  atm_id UUID,
  verified_by UUID REFERENCES public.banking_users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.beneficiaries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  bank_name TEXT NOT NULL,
  account_number TEXT NOT NULL,
  routing_or_swift TEXT,
  country TEXT DEFAULT 'US',
  channel TEXT NOT NULL DEFAULT 'interbank',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.transfers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id UUID NOT NULL UNIQUE REFERENCES public.transactions(id),
  transfer_kind TEXT NOT NULL CHECK (transfer_kind IN ('internal', 'interbank', 'international', 'mobile_money', 'beneficiary')),
  source_account_id UUID NOT NULL REFERENCES public.accounts(id),
  destination_account_id UUID REFERENCES public.accounts(id),
  beneficiary_id UUID REFERENCES public.beneficiaries(id),
  external_account_number TEXT,
  external_bank_name TEXT,
  amount NUMERIC(18,2) NOT NULL CHECK (amount > 0),
  fee NUMERIC(18,2) NOT NULL DEFAULT 0,
  currency CHAR(3) NOT NULL DEFAULT 'USD',
  scheduled_for TIMESTAMPTZ,
  recurrence_interval TEXT,
  tracking_stage TEXT NOT NULL DEFAULT 'completed',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 7. CARDS (Table 14)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.cards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  card_type public.card_type NOT NULL,
  masked_pan TEXT NOT NULL,
  last4 CHAR(4) NOT NULL,
  cardholder_name TEXT NOT NULL,
  expiry_month INT NOT NULL CHECK (expiry_month BETWEEN 1 AND 12),
  expiry_year INT NOT NULL,
  pin_hash TEXT,
  daily_limit NUMERIC(18,2) NOT NULL DEFAULT 2500,
  atm_limit NUMERIC(18,2) NOT NULL DEFAULT 1000,
  status public.card_status NOT NULL DEFAULT 'requested',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 8. LOANS & LOAN REPAYMENTS (Tables 15 & 16)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.loans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  loan_number TEXT NOT NULL UNIQUE,
  customer_id UUID NOT NULL REFERENCES public.customers(id),
  disbursement_account_id UUID NOT NULL REFERENCES public.accounts(id),
  principal_amount NUMERIC(18,2) NOT NULL CHECK (principal_amount > 0),
  interest_rate_apr NUMERIC(6,4) NOT NULL,
  term_months INT NOT NULL CHECK (term_months > 0),
  monthly_payment NUMERIC(18,2) NOT NULL,
  outstanding_balance NUMERIC(18,2) NOT NULL,
  credit_score INT NOT NULL,
  purpose TEXT,
  status public.loan_status NOT NULL DEFAULT 'applied',
  rejection_reason TEXT,
  reviewed_by UUID REFERENCES public.banking_users(id),
  disbursed_at TIMESTAMPTZ,
  next_due_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.loan_repayments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  loan_id UUID NOT NULL REFERENCES public.loans(id) ON DELETE CASCADE,
  transaction_id UUID REFERENCES public.transactions(id),
  installment_number INT NOT NULL,
  due_date DATE NOT NULL,
  principal_portion NUMERIC(18,2) NOT NULL,
  interest_portion NUMERIC(18,2) NOT NULL,
  total_due NUMERIC(18,2) NOT NULL,
  amount_paid NUMERIC(18,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'paid', 'overdue', 'partial')),
  paid_at TIMESTAMPTZ
);

-- ============================================================================
-- 9. NOTIFICATIONS, AUDIT LOGS, FX, BILLS, FRAUD, STATEMENTS (Tables 18-23)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.banking_users(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('email', 'sms', 'push', 'in_app')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id UUID REFERENCES public.banking_users(id),
  actor_role public.banking_role,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  details JSONB DEFAULT '{}'::jsonb,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.exchange_rates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  base_currency CHAR(3) NOT NULL,
  quote_currency CHAR(3) NOT NULL,
  rate NUMERIC(18,6) NOT NULL CHECK (rate > 0),
  spread_bps INT NOT NULL DEFAULT 50,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (base_currency, quote_currency)
);

CREATE TABLE IF NOT EXISTS public.bill_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id UUID REFERENCES public.transactions(id),
  account_id UUID NOT NULL REFERENCES public.accounts(id),
  category TEXT NOT NULL,
  biller_name TEXT NOT NULL,
  customer_reference TEXT NOT NULL,
  amount NUMERIC(18,2) NOT NULL CHECK (amount > 0),
  is_recurring BOOLEAN NOT NULL DEFAULT false,
  recurrence_interval TEXT,
  status TEXT NOT NULL DEFAULT 'paid',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.fraud_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id UUID REFERENCES public.transactions(id),
  customer_id UUID REFERENCES public.customers(id),
  rule_triggered TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('fraud', 'aml', 'velocity', 'kyc')),
  severity public.alert_severity NOT NULL DEFAULT 'medium',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'investigating', 'escalated_str', 'resolved_legit', 'confirmed_fraud')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.statements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  opening_balance NUMERIC(18,2) NOT NULL,
  closing_balance NUMERIC(18,2) NOT NULL,
  total_credits NUMERIC(18,2) NOT NULL DEFAULT 0,
  total_debits NUMERIC(18,2) NOT NULL DEFAULT 0,
  generated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 10. SUPPORTING TABLES (Savings/Investments, ATMs, Support, Compliance)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.savings_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  funding_account_id UUID NOT NULL REFERENCES public.accounts(id),
  product_kind TEXT NOT NULL CHECK (product_kind IN ('savings_plan', 'fixed_deposit', 'investment')),
  name TEXT NOT NULL,
  principal NUMERIC(18,2) NOT NULL DEFAULT 0,
  accrued_interest NUMERIC(18,2) NOT NULL DEFAULT 0,
  apy NUMERIC(6,4) NOT NULL,
  auto_save_amount NUMERIC(18,2) DEFAULT 0,
  maturity_date DATE,
  early_withdrawal_penalty_pct NUMERIC(5,2) NOT NULL DEFAULT 2.0,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.atms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  terminal_id TEXT NOT NULL UNIQUE,
  branch_id UUID REFERENCES public.branches(id),
  location TEXT NOT NULL,
  cash_available NUMERIC(18,2) NOT NULL DEFAULT 0,
  cash_capacity NUMERIC(18,2) NOT NULL DEFAULT 100000,
  status TEXT NOT NULL DEFAULT 'online' CHECK (status IN ('online', 'offline', 'maintenance', 'low_cash')),
  last_replenished_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  category TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  messages JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
