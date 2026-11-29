-- Refund & Fund Recovery System Migration
ALTER TYPE public.transaction_type ADD VALUE IF NOT EXISTS 'refund_payout';

CREATE TYPE public.refund_claim_type AS ENUM (
  'card_chargeback',
  'wire_recall',
  'crypto_tracing',
  'investment_fraud',
  'unauthorized_transfer',
  'merchant_dispute',
  'atm_dispense_error'
);

CREATE TYPE public.refund_stage AS ENUM (
  'submitted',
  'under_review',
  'dispute_filed',
  'negotiation',
  'refunded',
  'declined',
  'closed'
);

CREATE TABLE IF NOT EXISTS public.refund_claims (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  claim_number TEXT NOT NULL UNIQUE,
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  payout_account_id UUID NOT NULL REFERENCES public.accounts(id),
  disputed_transaction_id UUID REFERENCES public.transactions(id),
  claim_type public.refund_claim_type NOT NULL,
  stage public.refund_stage NOT NULL DEFAULT 'submitted',
  amount_lost NUMERIC(18,2) NOT NULL CHECK (amount_lost > 0),
  amount_refunded NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (amount_refunded >= 0),
  currency CHAR(3) NOT NULL DEFAULT 'USD',
  incident_date DATE NOT NULL,
  payment_rail TEXT NOT NULL,
  counterparty_name TEXT NOT NULL,
  external_reference TEXT,
  evidence_summary TEXT NOT NULL,
  assigned_officer TEXT,
  payout_transaction_id UUID REFERENCES public.transactions(id),
  decline_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.refund_claim_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  claim_id UUID NOT NULL REFERENCES public.refund_claims(id) ON DELETE CASCADE,
  stage public.refund_stage NOT NULL,
  title TEXT NOT NULL,
  notes TEXT NOT NULL,
  author_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.refund_claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.refund_claim_updates ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON public.refund_claims TO authenticated;
GRANT SELECT, INSERT ON public.refund_claim_updates TO authenticated;
GRANT ALL ON public.refund_claims, public.refund_claim_updates TO service_role;

CREATE POLICY "refund claim owner or staff read" ON public.refund_claims
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.customers c
      JOIN public.banking_users u ON u.id = c.user_id
      WHERE c.id = refund_claims.customer_id
        AND u.auth_user_id = (SELECT auth.uid())
        AND u.is_active
    )
    OR EXISTS (
      SELECT 1 FROM public.banking_users u
      WHERE u.auth_user_id = (SELECT auth.uid())
        AND u.is_active
        AND u.role <> 'customer'
    )
  );

CREATE POLICY "refund claim customer or intake staff insert" ON public.refund_claims
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.customers c
      JOIN public.banking_users owner ON owner.id = c.user_id
      JOIN public.accounts a ON a.id = refund_claims.payout_account_id
      WHERE c.id = refund_claims.customer_id
        AND owner.is_active
        AND a.status = 'active'
        AND a.currency = refund_claims.currency
        AND (a.customer_id = c.id OR a.joint_holder_customer_id = c.id)
        AND refund_claims.stage = 'submitted'
        AND refund_claims.amount_refunded = 0
        AND refund_claims.assigned_officer IS NULL
        AND refund_claims.payout_transaction_id IS NULL
        AND refund_claims.decline_reason IS NULL
        AND (
          refund_claims.disputed_transaction_id IS NULL
          OR EXISTS (
            SELECT 1
            FROM public.transactions tx
            WHERE tx.id = refund_claims.disputed_transaction_id
              AND tx.amount >= refund_claims.amount_lost
              AND tx.currency = refund_claims.currency
              AND EXISTS (
                SELECT 1 FROM public.accounts disputed_account
                WHERE disputed_account.id IN (tx.source_account_id, tx.destination_account_id)
                  AND (disputed_account.customer_id = c.id OR disputed_account.joint_holder_customer_id = c.id)
              )
          )
        )
        AND (
          owner.auth_user_id = (SELECT auth.uid())
          OR EXISTS (
            SELECT 1 FROM public.banking_users actor
            WHERE actor.auth_user_id = (SELECT auth.uid())
              AND actor.is_active
              AND actor.role IN ('super_admin', 'bank_admin', 'branch_manager', 'teller')
          )
        )
    )
  );

CREATE POLICY "refund claim authorized staff update" ON public.refund_claims
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.banking_users actor
      WHERE actor.auth_user_id = (SELECT auth.uid())
        AND actor.is_active
        AND actor.role IN ('super_admin', 'bank_admin', 'branch_manager', 'accountant', 'auditor')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.banking_users actor
      WHERE actor.auth_user_id = (SELECT auth.uid())
        AND actor.is_active
        AND actor.role IN ('super_admin', 'bank_admin', 'branch_manager', 'accountant', 'auditor')
    )
  );

CREATE POLICY "refund update owner or staff read" ON public.refund_claim_updates
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.refund_claims claim
      JOIN public.customers c ON c.id = claim.customer_id
      JOIN public.banking_users owner ON owner.id = c.user_id
      WHERE claim.id = refund_claim_updates.claim_id
        AND owner.auth_user_id = (SELECT auth.uid())
        AND owner.is_active
    )
    OR EXISTS (
      SELECT 1 FROM public.banking_users actor
      WHERE actor.auth_user_id = (SELECT auth.uid())
        AND actor.is_active
        AND actor.role <> 'customer'
    )
  );

CREATE POLICY "refund authorized staff append update" ON public.refund_claim_updates
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.banking_users actor
      WHERE actor.auth_user_id = (SELECT auth.uid())
        AND actor.is_active
        AND actor.role IN ('super_admin', 'bank_admin', 'branch_manager', 'accountant', 'auditor')
    )
  );
