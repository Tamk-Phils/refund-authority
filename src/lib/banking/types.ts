// Core Banking System Domain Types — covers all 23 essential tables & 20 functional modules

export type BankingRole =
  | "super_admin"
  | "bank_admin"
  | "branch_manager"
  | "teller"
  | "loan_officer"
  | "accountant"
  | "auditor"
  | "customer";

export type PortalId = "customer" | "staff" | "admin" | "management";

export type CustomerClassification = "individual" | "business" | "organization" | "vip";
export type CustomerStatus = "pending" | "active" | "suspended" | "restricted" | "closed";
export type KycStatus = "not_submitted" | "pending" | "verified" | "rejected";
export type AccountTypeCode =
  "savings" | "current" | "fixed_deposit" | "business" | "foreign_currency";
export type AccountStatus = "pending" | "active" | "frozen" | "closed";

export type TransactionType =
  | "deposit"
  | "withdrawal"
  | "transfer"
  | "bill_payment"
  | "loan_disbursement"
  | "loan_repayment"
  | "card_purchase"
  | "fx_conversion"
  | "interest_credit"
  | "fee"
  | "reversal"
  | "refund_payout";

export type RefundClaimType =
  | "card_chargeback"
  | "wire_recall"
  | "crypto_tracing"
  | "investment_fraud"
  | "unauthorized_transfer"
  | "merchant_dispute"
  | "atm_dispense_error";

export type RefundStage =
  | "submitted"
  | "under_review"
  | "dispute_filed"
  | "negotiation"
  | "refunded"
  | "declined"
  | "closed";

export interface RefundClaimUpdate {
  id: string;
  stage: RefundStage;
  title: string;
  notes: string;
  authorName: string;
  createdAt: string;
}

export interface RefundClaim {
  id: string;
  claimNumber: string;
  customerId: string;
  payoutAccountId: string;
  disputedTransactionId?: string | undefined;
  claimType: RefundClaimType;
  stage: RefundStage;
  amountLost: number;
  amountRefunded: number;
  currency: string;
  incidentDate: string;
  paymentRail: string;
  counterpartyName: string;
  externalReference?: string | undefined;
  evidenceSummary: string;
  assignedOfficer?: string | undefined;
  payoutTransactionId?: string | undefined;
  declineReason?: string | undefined;
  updates: RefundClaimUpdate[];
  createdAt: string;
  updatedAt: string;
}

export type TransactionStatus = "pending" | "successful" | "failed" | "reversed" | "cancelled";
export type DepositMethod = "cash" | "mobile_money" | "bank_transfer" | "cheque";
export type WithdrawalMethod = "cash" | "atm" | "mobile";
export type TransferKind =
  "internal" | "interbank" | "international" | "mobile_money" | "beneficiary";
export type BillCategory =
  | "electricity"
  | "water"
  | "internet"
  | "television"
  | "school_fees"
  | "government_tax"
  | "insurance"
  | "airtime"
  | "merchant";

export interface BankingUser {
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  phone: string;
  role: BankingRole;
  twoFactorEnabled: boolean;
  failedLoginAttempts: number;
  lockedUntil?: string | undefined;
  passwordUpdatedAt: string;
  passwordExpiresAt: string;
  isActive: boolean;
  createdAt: string;
}

export interface Customer {
  id: string;
  userId: string;
  customerNumber: string;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  country: string;
  dateOfBirth: string;
  classification: CustomerClassification;
  status: CustomerStatus;
  kycStatus: KycStatus;
  kycDocumentType?: string | undefined;
  kycDocumentNumber?: string | undefined;
  kycVerifiedAt?: string | undefined;
  cddRiskScore: number; // 0-100
  cddRiskTier: "low" | "medium" | "high";
  branchId: string;
  lowBalanceThreshold: number;
  notificationPrefs: { email: boolean; sms: boolean; push: boolean };
  createdAt: string;
}

export interface Employee {
  id: string;
  userId: string;
  employeeNumber: string;
  fullName: string;
  email: string;
  role: BankingRole;
  branchId: string;
  department: string;
  title: string;
  status: "active" | "suspended";
  transactionsProcessed: number;
  loansReviewed: number;
  hiredAt: string;
}

export interface Branch {
  id: string;
  branchCode: string;
  name: string;
  address: string;
  city: string;
  country: string;
  phone: string;
  email: string;
  managerName: string;
  vaultCashBalance: number;
  status: "active" | "inactive";
  createdAt: string;
}

export interface AccountTypeConfig {
  code: AccountTypeCode;
  name: string;
  minBalance: number;
  interestRateApy: number;
  dailyWithdrawalLimit: number;
  dailyTransferLimit: number;
  monthlyFee: number;
}

export interface BankAccount {
  id: string;
  accountNumber: string;
  customerId: string;
  jointHolderCustomerId?: string | undefined;
  jointHolderName?: string | undefined;
  accountType: AccountTypeCode;
  currency: string;
  branchId: string;
  currentBalance: number;
  availableBalance: number;
  minimumBalance: number;
  dailyWithdrawalLimit: number;
  weeklyWithdrawalLimit: number;
  monthlyWithdrawalLimit: number;
  dailyTransferLimit: number;
  status: AccountStatus;
  openedAt: string;
  closedAt?: string | undefined;
}

export interface Transaction {
  id: string;
  reference: string;
  idempotencyKey: string;
  type: TransactionType;
  status: TransactionStatus;
  amount: number;
  fee: number;
  currency: string;
  sourceAccountId?: string | undefined;
  destinationAccountId?: string | undefined;
  branchId?: string | undefined;
  channel: "web" | "mobile" | "branch" | "atm" | "api";
  description: string;
  initiatedBy: string;
  reversedTransactionId?: string | undefined;
  metadata?: Record<string, string | number | boolean | undefined> | undefined;
  createdAt: string;
  settledAt?: string | undefined;
}

export interface LedgerEntry {
  id: string;
  transactionId: string;
  transactionRef: string;
  accountId?: string | undefined;
  glAccountCode: string; // e.g., "1010-CASH-VAULT", "2010-CUSTOMER-DEPOSITS", "4010-FEE-INCOME"
  direction: "debit" | "credit";
  amount: number;
  currency: string;
  balanceAfter?: number | undefined;
  createdAt: string;
}

export interface DepositRecord {
  id: string;
  transactionId: string;
  reference: string;
  accountId: string;
  method: DepositMethod;
  amount: number;
  currency: string;
  depositorName: string;
  chequeNumber?: string | undefined;
  branchId?: string | undefined;
  status: TransactionStatus;
  confirmedAt?: string | undefined;
  createdAt: string;
}

export interface WithdrawalRecord {
  id: string;
  transactionId: string;
  reference: string;
  accountId: string;
  method: WithdrawalMethod;
  amount: number;
  currency: string;
  branchId?: string | undefined;
  atmId?: string | undefined;
  verifiedBy: string;
  status: TransactionStatus;
  createdAt: string;
}

export interface Beneficiary {
  id: string;
  customerId: string;
  name: string;
  bankName: string;
  accountNumber: string;
  routingOrSwift: string;
  country: string;
  channel: TransferKind;
  createdAt: string;
}

export interface TransferRecord {
  id: string;
  transactionId?: string | undefined;
  reference: string;
  kind: TransferKind;
  sourceAccountId: string;
  destinationAccountId?: string | undefined;
  beneficiaryId?: string | undefined;
  recipientName: string;
  recipientBank: string;
  recipientAccount: string;
  amount: number;
  fee: number;
  currency: string;
  status: TransactionStatus | "scheduled";
  trackingStage:
    "initiated" | "compliance_check" | "clearing" | "settled" | "reversed" | "scheduled";
  scheduledFor?: string | undefined;
  recurrenceInterval?: "none" | "weekly" | "monthly" | undefined;
  createdAt: string;
}

export interface BankCard {
  id: string;
  accountId: string;
  customerId: string;
  cardType: "debit" | "credit" | "virtual";
  maskedPan: string;
  last4: string;
  cardholderName: string;
  expiryMonth: number;
  expiryYear: number;
  pinHash: string;
  dailyLimit: number;
  atmLimit: number;
  spentToday: number;
  status:
    "requested" | "issued" | "active" | "blocked_temp" | "blocked_perm" | "replaced" | "expired";
  createdAt: string;
}

export interface LoanRepaymentInstallment {
  installmentNumber: number;
  dueDate: string;
  principalPortion: number;
  interestPortion: number;
  totalDue: number;
  amountPaid: number;
  status: "scheduled" | "paid" | "overdue" | "partial";
  paidAt?: string | undefined;
}

export interface Loan {
  id: string;
  loanNumber: string;
  customerId: string;
  disbursementAccountId: string;
  principalAmount: number;
  interestRateApr: number;
  termMonths: number;
  monthlyPayment: number;
  outstandingBalance: number;
  creditScore: number;
  purpose: string;
  status:
    | "applied"
    | "under_review"
    | "approved"
    | "rejected"
    | "active"
    | "overdue"
    | "restructured"
    | "closed";
  rejectionReason?: string | undefined;
  reviewedBy?: string | undefined;
  disbursedAt?: string | undefined;
  schedule: LoanRepaymentInstallment[];
  createdAt: string;
}

export interface BillPayment {
  id: string;
  transactionId?: string | undefined;
  reference: string;
  accountId: string;
  category: BillCategory;
  billerName: string;
  customerReference: string;
  amount: number;
  currency: string;
  isRecurring: boolean;
  recurrenceInterval?: "monthly" | "quarterly" | undefined;
  nextRunDate?: string | undefined;
  status: "paid" | "scheduled" | "failed";
  createdAt: string;
}

export interface SavingsInvestment {
  id: string;
  customerId: string;
  fundingAccountId: string;
  kind: "savings_plan" | "fixed_deposit" | "investment";
  name: string;
  principal: number;
  accruedInterest: number;
  apy: number;
  autoSaveAmount: number;
  maturityDate?: string | undefined;
  earlyWithdrawalPenaltyPct: number;
  status: "active" | "matured" | "withdrawn_early";
  createdAt: string;
}

export interface BankNotification {
  id: string;
  userId: string;
  category:
    | "transaction"
    | "deposit"
    | "withdrawal"
    | "login"
    | "low_balance"
    | "loan_reminder"
    | "otp"
    | "system";
  channel: "email" | "sms" | "push" | "in_app";
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface FraudAlert {
  id: string;
  transactionId?: string | undefined;
  transactionRef?: string | undefined;
  customerId?: string | undefined;
  ruleTriggered: string;
  category: "fraud" | "aml" | "velocity" | "kyc";
  severity: "low" | "medium" | "high" | "critical";
  status: "open" | "investigating" | "escalated_str" | "resolved_legit" | "confirmed_fraud";
  notes?: string | undefined;
  createdAt: string;
  resolvedAt?: string | undefined;
}

export interface StrReport {
  id: string;
  reportNumber: string;
  fraudAlertId?: string | undefined;
  customerId: string;
  summary: string;
  amountInvolved: number;
  status: "draft" | "filed_with_fiu";
  filedBy: string;
  createdAt: string;
  filedAt?: string | undefined;
}

export interface ExchangeRate {
  id: string;
  base: string;
  quote: string;
  rate: number;
  spreadBps: number;
  updatedAt: string;
}

export interface FxConversionRecord {
  id: string;
  transactionId: string;
  reference: string;
  sourceAccountId: string;
  destinationAccountId?: string | undefined;
  fromCurrency: string;
  toCurrency: string;
  sourceAmount: number;
  convertedAmount: number;
  rateApplied: number;
  feeAmount: number;
  createdAt: string;
}

export interface AtmTerminal {
  id: string;
  terminalId: string;
  branchId: string;
  location: string;
  cashAvailable: number;
  cashCapacity: number;
  status: "online" | "offline" | "maintenance" | "low_cash";
  lastReplenishedAt: string;
  errorLogs: { id: string; code: string; message: string; timestamp: string }[];
}

export interface SupportTicket {
  id: string;
  ticketNumber: string;
  customerId: string;
  subject: string;
  category: "account" | "card" | "transfer" | "loan" | "fraud" | "general";
  status: "open" | "in_progress" | "resolved";
  messages: { sender: string; role: string; body: string; timestamp: string }[];
  createdAt: string;
}

export interface UserSession {
  id: string;
  userId: string;
  deviceId: string;
  deviceName: string;
  ipAddress: string;
  location: string;
  startedAt: string;
  lastActiveAt: string;
  active: boolean;
}

export interface UserDevice {
  id: string;
  userId: string;
  name: string;
  os: string;
  browser: string;
  trusted: boolean;
  lastSeenAt: string;
}

export interface AuditLog {
  id: string;
  actorUserId: string;
  actorName: string;
  actorRole: BankingRole;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  ipAddress: string;
  createdAt: string;
}

export interface StatementRecord {
  id: string;
  accountId: string;
  periodStart: string;
  periodEnd: string;
  openingBalance: number;
  closingBalance: number;
  totalCredits: number;
  totalDebits: number;
  generatedAt: string;
}

export interface SystemConfig {
  bankName: string;
  baseCurrency: string;
  supportedCurrencies: string[];
  fees: {
    interbankTransferFee: number;
    internationalWireFee: number;
    mobileMoneyFee: number;
    atmWithdrawalFee: number;
    fxSpreadPct: number;
    cardReplacementFee: number;
  };
  interestRates: {
    savingsApy: number;
    fixedDepositApy: number;
    investmentApy: number;
    personalLoanApr: number;
    businessLoanApr: number;
  };
  limits: {
    amlSingleTxThreshold: number;
    fraudHighAmountThreshold: number;
    maxFailedLoginAttempts: number;
    lockoutMinutes: number;
    sessionTimeoutMinutes: number;
  };
  operationalExpensesMonthly: number;
}

export interface BankingState {
  version: number;
  currentUserId: string | null;
  pending2fa: { userId: string; otpCode: string; expiresAt: string } | null;
  users: BankingUser[];
  customers: Customer[];
  employees: Employee[];
  branches: Branch[];
  accountTypes: AccountTypeConfig[];
  accounts: BankAccount[];
  transactions: Transaction[];
  ledgerEntries: LedgerEntry[];
  deposits: DepositRecord[];
  withdrawals: WithdrawalRecord[];
  beneficiaries: Beneficiary[];
  transfers: TransferRecord[];
  cards: BankCard[];
  loans: Loan[];
  billPayments: BillPayment[];
  savingsProducts: SavingsInvestment[];
  notifications: BankNotification[];
  fraudAlerts: FraudAlert[];
  strReports: StrReport[];
  exchangeRates: ExchangeRate[];
  fxConversions: FxConversionRecord[];
  atms: AtmTerminal[];
  supportTickets: SupportTicket[];
  sessions: UserSession[];
  devices: UserDevice[];
  auditLogs: AuditLog[];
  statements: StatementRecord[];
  refundClaims: RefundClaim[];
  config: SystemConfig;
  rolePermissions: Record<BankingRole, string[]>;
}
