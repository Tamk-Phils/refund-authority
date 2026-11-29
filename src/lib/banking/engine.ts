import { buildAmortizationSchedule } from "./seed";
import { hasPermission } from "./rbac";
import type {
  AccountStatus,
  AccountTypeCode,
  AtmTerminal,
  BankAccount,
  BankCard,
  BankingRole,
  BankingState,
  BankNotification,
  BillCategory,
  Customer,
  CustomerClassification,
  CustomerStatus,
  DepositMethod,
  FraudAlert,
  KycStatus,
  LedgerEntry,
  Loan,
  RefundClaim,
  RefundClaimType,
  RefundStage,
  SavingsInvestment,
  Transaction,
  TransactionType,
  TransferKind,
  WithdrawalMethod,
} from "./types";

export interface EngineResult<T = unknown> {
  ok: boolean;
  message: string;
  state: BankingState;
  data?: T | undefined;
}

const uid = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

const nowIso = () => new Date().toISOString();

const makeTxRef = (prefix = "TXN") => {
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `${prefix}-${stamp}-${Math.floor(1000 + Math.random() * 9000)}`;
};

export function generateAccountNumber(branchCode: string): string {
  const b = branchCode.replace(/\D/g, "").padStart(3, "0").slice(-3);
  const rand = Math.floor(10000000 + Math.random() * 89999999);
  return `${b}${rand}`;
}

export function maskSensitive(value: string, visibleEnd = 4): string {
  if (!value || value.length <= visibleEnd) return "••••";
  return `${"•".repeat(Math.max(4, value.length - visibleEnd))}${value.slice(-visibleEnd)}`;
}

export function simpleChecksumHash(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `sha256:${(h >>> 0).toString(16).padStart(8, "0")}${Math.abs(input.length * 97).toString(16)}`;
}

function getActor(state: BankingState) {
  const user = state.users.find((u) => u.id === state.currentUserId);
  return {
    id: user?.id ?? "system",
    name: user?.fullName ?? "System",
    role: (user?.role ?? "super_admin") as BankingRole,
  };
}

function appendAudit(
  state: BankingState,
  action: string,
  entityType: string,
  entityId: string,
  details: string,
): BankingState {
  const actor = getActor(state);
  return {
    ...state,
    auditLogs: [
      {
        id: uid("aud"),
        actorUserId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        action,
        entityType,
        entityId,
        details,
        ipAddress: "10.24.18.9",
        createdAt: nowIso(),
      },
      ...state.auditLogs,
    ],
  };
}

function pushNotification(
  state: BankingState,
  userId: string,
  category: BankNotification["category"],
  channel: BankNotification["channel"],
  title: string,
  message: string,
): BankingState {
  return {
    ...state,
    notifications: [
      {
        id: uid("notif"),
        userId,
        category,
        channel,
        title,
        message,
        isRead: false,
        createdAt: nowIso(),
      },
      ...state.notifications,
    ],
  };
}

// ============================================================================
// CORE DOUBLE-ENTRY LEDGER ENGINE (Idempotent, Atomic, Fraud/AML Screened)
// ============================================================================
interface PostLedgerParams {
  type: TransactionType;
  amount: number;
  fee?: number | undefined;
  currency: string;
  sourceAccountId?: string | undefined;
  destinationAccountId?: string | undefined;
  debitGlCode: string;
  creditGlCode: string;
  channel: Transaction["channel"];
  branchId?: string | undefined;
  description: string;
  idempotencyKey?: string | undefined;
  metadata?: Record<string, string | number | boolean | undefined>;
}

export function postDoubleEntry(
  state: BankingState,
  params: PostLedgerParams,
): EngineResult<Transaction> {
  const amount = Number(params.amount.toFixed(2));
  const fee = Number((params.fee ?? 0).toFixed(2));
  if (amount <= 0) {
    return { ok: false, message: "Transaction amount must be greater than zero.", state };
  }

  const idemKey = params.idempotencyKey ?? uid("idem");
  const existing = state.transactions.find((t) => t.idempotencyKey === idemKey);
  if (existing) {
    return {
      ok: true,
      message: `Idempotent replay prevented duplicate posting (${existing.reference}).`,
      state,
      data: existing,
    };
  }

  let accounts = [...state.accounts];
  let sourceAcct: BankAccount | undefined;
  let destAcct: BankAccount | undefined;

  if (params.sourceAccountId) {
    sourceAcct = accounts.find((a) => a.id === params.sourceAccountId);
    if (!sourceAcct) return { ok: false, message: "Source account not found.", state };
    if (sourceAcct.status !== "active") {
      return { ok: false, message: `Source account is ${sourceAcct.status}.`, state };
    }
    const totalDebit = Number((amount + fee).toFixed(2));
    if (sourceAcct.availableBalance - totalDebit < sourceAcct.minimumBalance) {
      return {
        ok: false,
        message: `Insufficient funds or minimum balance breach (min ${sourceAcct.currency} ${sourceAcct.minimumBalance.toFixed(2)}).`,
        state,
      };
    }
  }

  if (params.destinationAccountId) {
    destAcct = accounts.find((a) => a.id === params.destinationAccountId);
    if (!destAcct) return { ok: false, message: "Destination account not found.", state };
    if (destAcct.status !== "active") {
      return { ok: false, message: `Destination account is ${destAcct.status}.`, state };
    }
  }

  const actor = getActor(state);
  const txId = uid("tx");
  const ref = makeTxRef();
  const ts = nowIso();

  const tx: Transaction = {
    id: txId,
    reference: ref,
    idempotencyKey: idemKey,
    type: params.type,
    status: "successful",
    amount,
    fee,
    currency: params.currency,
    sourceAccountId: params.sourceAccountId,
    destinationAccountId: params.destinationAccountId,
    branchId: params.branchId,
    channel: params.channel,
    description: params.description,
    initiatedBy: actor.id,
    metadata: params.metadata,
    createdAt: ts,
    settledAt: ts,
  };

  const newEntries: LedgerEntry[] = [];

  if (sourceAcct) {
    const updatedBal = Number((sourceAcct.currentBalance - amount - fee).toFixed(2));
    sourceAcct = {
      ...sourceAcct,
      currentBalance: updatedBal,
      availableBalance: updatedBal,
    };
    accounts = accounts.map((a) => (a.id === sourceAcct!.id ? sourceAcct! : a));
    newEntries.push({
      id: uid("le"),
      transactionId: txId,
      transactionRef: ref,
      accountId: sourceAcct.id,
      glAccountCode: params.debitGlCode,
      direction: "debit",
      amount,
      currency: params.currency,
      balanceAfter: Number((updatedBal + fee).toFixed(2)),
      createdAt: ts,
    });
  } else {
    newEntries.push({
      id: uid("le"),
      transactionId: txId,
      transactionRef: ref,
      glAccountCode: params.debitGlCode,
      direction: "debit",
      amount,
      currency: params.currency,
      createdAt: ts,
    });
  }

  if (destAcct) {
    const updatedBal = Number((destAcct.currentBalance + amount).toFixed(2));
    destAcct = {
      ...destAcct,
      currentBalance: updatedBal,
      availableBalance: updatedBal,
    };
    accounts = accounts.map((a) => (a.id === destAcct!.id ? destAcct! : a));
    newEntries.push({
      id: uid("le"),
      transactionId: txId,
      transactionRef: ref,
      accountId: destAcct.id,
      glAccountCode: params.creditGlCode,
      direction: "credit",
      amount,
      currency: params.currency,
      balanceAfter: updatedBal,
      createdAt: ts,
    });
  } else {
    newEntries.push({
      id: uid("le"),
      transactionId: txId,
      transactionRef: ref,
      glAccountCode: params.creditGlCode,
      direction: "credit",
      amount,
      currency: params.currency,
      createdAt: ts,
    });
  }

  if (fee > 0 && sourceAcct) {
    newEntries.push(
      {
        id: uid("le"),
        transactionId: txId,
        transactionRef: ref,
        accountId: sourceAcct.id,
        glAccountCode: "2010-CUSTOMER-DEPOSITS",
        direction: "debit",
        amount: fee,
        currency: params.currency,
        balanceAfter: sourceAcct.currentBalance,
        createdAt: ts,
      },
      {
        id: uid("le"),
        transactionId: txId,
        transactionRef: ref,
        glAccountCode: "4010-FEE-INCOME",
        direction: "credit",
        amount: fee,
        currency: params.currency,
        createdAt: ts,
      },
    );
  }

  let nextState: BankingState = {
    ...state,
    accounts,
    transactions: [tx, ...state.transactions],
    ledgerEntries: [...newEntries, ...state.ledgerEntries],
  };

  // Automatic Fraud & AML Screening
  const alerts: FraudAlert[] = [];
  if (amount >= state.config.limits.amlSingleTxThreshold) {
    alerts.push({
      id: uid("frd"),
      transactionId: txId,
      transactionRef: ref,
      customerId: sourceAcct?.customerId ?? destAcct?.customerId,
      ruleTriggered: `AML Threshold Exceeded (>= ${params.currency} ${state.config.limits.amlSingleTxThreshold.toLocaleString()})`,
      category: "aml",
      severity: amount >= state.config.limits.fraudHighAmountThreshold ? "critical" : "high",
      status: "open",
      createdAt: ts,
    });
  }
  if (alerts.length > 0) {
    nextState = { ...nextState, fraudAlerts: [...alerts, ...nextState.fraudAlerts] };
  }

  // Automatic Customer Notifications (Transaction / Low Balance)
  if (sourceAcct) {
    const cust = nextState.customers.find((c) => c.id === sourceAcct!.customerId);
    if (cust) {
      nextState = pushNotification(
        nextState,
        cust.userId,
        params.type === "withdrawal" ? "withdrawal" : "transaction",
        cust.notificationPrefs.push ? "push" : "email",
        `${params.type.replace("_", " ").toUpperCase()} — ${ref}`,
        `${params.currency} ${(amount + fee).toFixed(2)} debited from ${sourceAcct.accountNumber}. New balance: ${sourceAcct.currentBalance.toFixed(2)}.`,
      );
      if (sourceAcct.availableBalance < cust.lowBalanceThreshold) {
        nextState = pushNotification(
          nextState,
          cust.userId,
          "low_balance",
          "sms",
          "Low Balance Alert",
          `Account ${sourceAcct.accountNumber} balance (${params.currency} ${sourceAcct.availableBalance.toFixed(2)}) is below your ${cust.lowBalanceThreshold} alert threshold.`,
        );
      }
    }
  }
  if (destAcct) {
    const cust = nextState.customers.find((c) => c.id === destAcct!.customerId);
    if (cust) {
      nextState = pushNotification(
        nextState,
        cust.userId,
        params.type === "deposit" ? "deposit" : "transaction",
        "email",
        `Funds Credited — ${ref}`,
        `${params.currency} ${amount.toFixed(2)} credited to ${destAcct.accountNumber}. New balance: ${destAcct.currentBalance.toFixed(2)}.`,
      );
    }
  }

  nextState = appendAudit(
    nextState,
    `TX_${params.type.toUpperCase()}`,
    "transaction",
    ref,
    `${params.description} (${params.currency} ${amount.toFixed(2)}${fee > 0 ? ` + fee ${fee.toFixed(2)}` : ""})`,
  );

  return {
    ok: true,
    message: `Transaction ${ref} settled successfully.`,
    state: nextState,
    data: tx,
  };
}

// ============================================================================
// 1. AUTHENTICATION, 2FA, LOCKOUT, REGISTRATION, SESSIONS & DEVICES
// ============================================================================
export function registerCustomer(
  state: BankingState,
  input: {
    fullName: string;
    email: string;
    password: string;
    phone: string;
    address: string;
    country: string;
    dateOfBirth: string;
    classification: CustomerClassification;
    branchId: string;
    initialAccountType: AccountTypeCode;
    currency?: string | undefined;
  },
): EngineResult<Customer> {
  if (state.users.some((u) => u.email.toLowerCase() === input.email.toLowerCase())) {
    return { ok: false, message: "An account with this email already exists.", state };
  }
  if (input.password.length < 6) {
    return { ok: false, message: "Password must be at least 6 characters.", state };
  }

  const ts = nowIso();
  const userId = uid("usr");
  const custId = uid("cust");
  const branch = state.branches.find((b) => b.id === input.branchId) ?? state.branches[0]!;
  const acctType =
    state.accountTypes.find((t) => t.code === input.initialAccountType) ?? state.accountTypes[0]!;

  const newUser = {
    id: userId,
    email: input.email.trim().toLowerCase(),
    passwordHash: input.password,
    fullName: input.fullName.trim(),
    phone: input.phone.trim(),
    role: "customer" as BankingRole,
    twoFactorEnabled: false,
    failedLoginAttempts: 0,
    passwordUpdatedAt: ts,
    passwordExpiresAt: new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10),
    isActive: true,
    createdAt: ts,
  };

  const newCustomer: Customer = {
    id: custId,
    userId,
    customerNumber: `CIF-${Math.floor(100050 + Math.random() * 899940)}`,
    fullName: input.fullName.trim(),
    email: newUser.email,
    phone: input.phone.trim(),
    address: input.address.trim(),
    country: input.country || "US",
    dateOfBirth: input.dateOfBirth || "1990-01-01",
    classification: input.classification,
    status: "active",
    kycStatus: "pending",
    cddRiskScore: input.classification === "business" ? 40 : 20,
    cddRiskTier: input.classification === "business" ? "medium" : "low",
    branchId: branch.id,
    lowBalanceThreshold: 500,
    notificationPrefs: { email: true, sms: true, push: true },
    createdAt: ts,
  };

  const newAccount: BankAccount = {
    id: uid("acc"),
    accountNumber: generateAccountNumber(branch.branchCode),
    customerId: custId,
    accountType: acctType.code,
    currency: input.currency || state.config.baseCurrency,
    branchId: branch.id,
    currentBalance: 0,
    availableBalance: 0,
    minimumBalance: acctType.minBalance,
    dailyWithdrawalLimit: acctType.dailyWithdrawalLimit,
    weeklyWithdrawalLimit: acctType.dailyWithdrawalLimit * 4,
    monthlyWithdrawalLimit: acctType.dailyWithdrawalLimit * 12,
    dailyTransferLimit: acctType.dailyTransferLimit,
    status: "active",
    openedAt: ts,
  };

  let next: BankingState = {
    ...state,
    users: [...state.users, newUser],
    customers: [newCustomer, ...state.customers],
    accounts: [newAccount, ...state.accounts],
  };

  next = pushNotification(
    next,
    userId,
    "system",
    "email",
    "Welcome to Summit Core Banking",
    `Your customer profile (${newCustomer.customerNumber}) and account ${newAccount.accountNumber} are ready.`,
  );
  next = appendAudit(
    next,
    "CUSTOMER_REGISTERED",
    "customer",
    newCustomer.customerNumber,
    `Registered ${newCustomer.fullName}`,
  );

  return {
    ok: true,
    message: `Customer ${newCustomer.customerNumber} registered with account ${newAccount.accountNumber}.`,
    state: next,
    data: newCustomer,
  };
}

export function loginUser(
  state: BankingState,
  email: string,
  password: string,
): EngineResult<{ requires2fa: boolean; otpCode?: string }> {
  const user = state.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
  if (!user) return { ok: false, message: "Invalid email or password.", state };
  if (!user.isActive) return { ok: false, message: "This user account has been suspended.", state };

  if (user.lockedUntil && new Date(user.lockedUntil).getTime() > Date.now()) {
    return {
      ok: false,
      message: `Account locked due to repeated failed attempts until ${new Date(user.lockedUntil).toLocaleTimeString()}.`,
      state,
    };
  }

  if (user.passwordHash !== password) {
    const attempts = user.failedLoginAttempts + 1;
    const lockedUntil =
      attempts >= state.config.limits.maxFailedLoginAttempts
        ? new Date(Date.now() + state.config.limits.lockoutMinutes * 60000).toISOString()
        : undefined;
    const users = state.users.map((u) =>
      u.id === user.id ? { ...u, failedLoginAttempts: attempts, lockedUntil } : u,
    );
    return {
      ok: false,
      message: lockedUntil
        ? `Account locked for ${state.config.limits.lockoutMinutes} minutes after ${attempts} failed attempts.`
        : `Invalid password (${attempts}/${state.config.limits.maxFailedLoginAttempts} attempts).`,
      state: { ...state, users },
    };
  }

  const users = state.users.map((u) =>
    u.id === user.id ? { ...u, failedLoginAttempts: 0, lockedUntil: undefined } : u,
  );

  if (user.twoFactorEnabled) {
    const otpCode = String(Math.floor(100000 + Math.random() * 900000));
    let next: BankingState = {
      ...state,
      users,
      pending2fa: {
        userId: user.id,
        otpCode,
        expiresAt: new Date(Date.now() + 5 * 60000).toISOString(),
      },
    };
    next = pushNotification(
      next,
      user.id,
      "otp",
      "sms",
      "Your One-Time Password (OTP)",
      `Use code ${otpCode} to complete sign-in. Expires in 5 minutes.`,
    );
    return {
      ok: true,
      message: `2FA required. OTP sent via SMS (Demo OTP: ${otpCode}).`,
      state: next,
      data: { requires2fa: true, otpCode },
    };
  }

  return completeSignIn({ ...state, users }, user.id);
}

export function verify2faOtp(state: BankingState, code: string): EngineResult {
  if (!state.pending2fa) return { ok: false, message: "No pending 2FA challenge.", state };
  if (state.pending2fa.otpCode !== code.trim()) {
    return { ok: false, message: "Invalid OTP code.", state };
  }
  return completeSignIn({ ...state, pending2fa: null }, state.pending2fa.userId);
}

export function completeSignIn(
  state: BankingState,
  userId: string,
): EngineResult<{ requires2fa: boolean }> {
  const user = state.users.find((u) => u.id === userId);
  if (!user) return { ok: false, message: "User not found.", state };
  const ts = nowIso();
  const sessId = uid("sess");
  let next: BankingState = {
    ...state,
    currentUserId: userId,
    pending2fa: null,
    sessions: [
      {
        id: sessId,
        userId,
        deviceId: "dev-web",
        deviceName: "Web Browser Session",
        ipAddress: "10.24.18.9",
        location: "Wilmington, DE",
        startedAt: ts,
        lastActiveAt: ts,
        active: true,
      },
      ...state.sessions,
    ],
  };
  next = pushNotification(
    next,
    userId,
    "login",
    "email",
    "New Login Alert",
    `Signed in as ${user.fullName} from Web Browser Session.`,
  );
  next = appendAudit(next, "USER_LOGIN", "user", user.id, `${user.email} signed in (${user.role})`);
  return {
    ok: true,
    message: `Signed in as ${user.fullName}.`,
    state: next,
    data: { requires2fa: false },
  };
}

// ============================================================================
// 2. BANK ACCOUNTS, DEPOSITS, WITHDRAWALS, TRANSFERS
// ============================================================================
export function createBankAccount(
  state: BankingState,
  input: {
    customerId: string;
    accountType: AccountTypeCode;
    currency: string;
    branchId: string;
    jointHolderCustomerId?: string | undefined;
    openingDeposit?: number | undefined;
  },
): EngineResult<BankAccount> {
  const cust = state.customers.find((c) => c.id === input.customerId);
  if (!cust) return { ok: false, message: "Customer not found.", state };
  const branch = state.branches.find((b) => b.id === input.branchId) ?? state.branches[0]!;
  const cfg =
    state.accountTypes.find((t) => t.code === input.accountType) ?? state.accountTypes[0]!;
  const joint = input.jointHolderCustomerId
    ? state.customers.find((c) => c.id === input.jointHolderCustomerId)
    : undefined;

  const acct: BankAccount = {
    id: uid("acc"),
    accountNumber: generateAccountNumber(branch.branchCode),
    customerId: cust.id,
    jointHolderCustomerId: joint?.id,
    jointHolderName: joint?.fullName,
    accountType: cfg.code,
    currency: input.currency || "USD",
    branchId: branch.id,
    currentBalance: 0,
    availableBalance: 0,
    minimumBalance: cfg.minBalance,
    dailyWithdrawalLimit: cfg.dailyWithdrawalLimit,
    weeklyWithdrawalLimit: cfg.dailyWithdrawalLimit * 4,
    monthlyWithdrawalLimit: cfg.dailyWithdrawalLimit * 12,
    dailyTransferLimit: cfg.dailyTransferLimit,
    status: "active",
    openedAt: nowIso(),
  };

  let next: BankingState = { ...state, accounts: [acct, ...state.accounts] };
  next = appendAudit(
    next,
    "ACCOUNT_CREATED",
    "account",
    acct.accountNumber,
    `Opened ${cfg.name} (${acct.currency}) for ${cust.fullName}`,
  );

  if (input.openingDeposit && input.openingDeposit > 0) {
    const dep = processDeposit(next, {
      accountId: acct.id,
      amount: input.openingDeposit,
      method: "cash",
      depositorName: cust.fullName,
      branchId: branch.id,
    });
    if (dep.ok) next = dep.state;
  }

  return { ok: true, message: `Account ${acct.accountNumber} created.`, state: next, data: acct };
}

export function updateAccountStatus(
  state: BankingState,
  accountId: string,
  status: AccountStatus,
): EngineResult {
  const acct = state.accounts.find((a) => a.id === accountId);
  if (!acct) return { ok: false, message: "Account not found.", state };
  if (status === "closed" && acct.currentBalance !== 0) {
    return { ok: false, message: "Account balance must be 0.00 before closing.", state };
  }
  const accounts = state.accounts.map((a) =>
    a.id === accountId
      ? { ...a, status, closedAt: status === "closed" ? nowIso() : a.closedAt }
      : a,
  );
  const next = appendAudit(
    { ...state, accounts },
    `ACCOUNT_${status.toUpperCase()}`,
    "account",
    acct.accountNumber,
    `Changed account status to ${status}`,
  );
  return { ok: true, message: `Account ${acct.accountNumber} marked ${status}.`, state: next };
}

export function processDeposit(
  state: BankingState,
  input: {
    accountId: string;
    amount: number;
    method: DepositMethod;
    depositorName: string;
    chequeNumber?: string | undefined;
    branchId?: string | undefined;
  },
): EngineResult<Transaction> {
  const acct = state.accounts.find((a) => a.id === input.accountId);
  if (!acct) return { ok: false, message: "Account not found.", state };

  const glDebit =
    input.method === "cash"
      ? "1010-CASH-VAULT"
      : input.method === "mobile_money"
        ? "1012-MOBILE-SETTLEMENT"
        : "1015-CLEARING-SETTLEMENT";

  const res = postDoubleEntry(state, {
    type: "deposit",
    amount: input.amount,
    currency: acct.currency,
    destinationAccountId: acct.id,
    debitGlCode: glDebit,
    creditGlCode: "2010-CUSTOMER-DEPOSITS",
    channel: input.method === "mobile_money" ? "mobile" : "branch",
    branchId: input.branchId ?? acct.branchId,
    description: `${input.method.replace("_", " ")} deposit by ${input.depositorName}${input.chequeNumber ? ` (Cheque #${input.chequeNumber})` : ""}`,
  });
  if (!res.ok || !res.data) return res;

  let next = res.state;
  if (input.method === "cash") {
    const bId = input.branchId ?? acct.branchId;
    next = {
      ...next,
      branches: next.branches.map((b) =>
        b.id === bId
          ? { ...b, vaultCashBalance: Number((b.vaultCashBalance + input.amount).toFixed(2)) }
          : b,
      ),
    };
  }

  next = {
    ...next,
    deposits: [
      {
        id: uid("dep"),
        transactionId: res.data.id,
        reference: res.data.reference,
        accountId: acct.id,
        method: input.method,
        amount: input.amount,
        currency: acct.currency,
        depositorName: input.depositorName,
        chequeNumber: input.chequeNumber,
        branchId: input.branchId ?? acct.branchId,
        status: "successful",
        confirmedAt: nowIso(),
        createdAt: nowIso(),
      },
      ...next.deposits,
    ],
  };

  return {
    ok: true,
    message: `Deposit ${res.data.reference} confirmed.`,
    state: next,
    data: res.data,
  };
}

export function processWithdrawal(
  state: BankingState,
  input: {
    accountId: string;
    amount: number;
    method: WithdrawalMethod;
    branchId?: string | undefined;
    atmId?: string | undefined;
  },
): EngineResult<Transaction> {
  const acct = state.accounts.find((a) => a.id === input.accountId);
  if (!acct) return { ok: false, message: "Account not found.", state };

  // Check daily withdrawal limit
  const today = new Date().toISOString().slice(0, 10);
  const withdrawnToday = state.withdrawals
    .filter(
      (w) => w.accountId === acct.id && w.status === "successful" && w.createdAt.startsWith(today),
    )
    .reduce((sum, w) => sum + w.amount, 0);

  if (withdrawnToday + input.amount > acct.dailyWithdrawalLimit) {
    return {
      ok: false,
      message: `Exceeds daily withdrawal limit (${acct.currency} ${acct.dailyWithdrawalLimit.toLocaleString()}). Used today: ${withdrawnToday.toFixed(2)}.`,
      state,
    };
  }

  const fee = input.method === "atm" ? state.config.fees.atmWithdrawalFee : 0;

  if (input.method === "atm" && input.atmId) {
    const atm = state.atms.find((a) => a.id === input.atmId);
    if (!atm || atm.status === "offline" || atm.status === "maintenance") {
      return { ok: false, message: "Selected ATM is unavailable.", state };
    }
    if (atm.cashAvailable < input.amount) {
      return { ok: false, message: "ATM has insufficient cash available.", state };
    }
  }

  const res = postDoubleEntry(state, {
    type: "withdrawal",
    amount: input.amount,
    fee,
    currency: acct.currency,
    sourceAccountId: acct.id,
    debitGlCode: "2010-CUSTOMER-DEPOSITS",
    creditGlCode: input.method === "atm" ? "1011-ATM-CASH" : "1010-CASH-VAULT",
    channel: input.method === "atm" ? "atm" : input.method === "mobile" ? "mobile" : "branch",
    branchId: input.branchId ?? acct.branchId,
    description: `${input.method.toUpperCase()} withdrawal from ${acct.accountNumber}`,
  });
  if (!res.ok || !res.data) return res;

  let next = res.state;
  if (input.method === "cash") {
    const bId = input.branchId ?? acct.branchId;
    next = {
      ...next,
      branches: next.branches.map((b) =>
        b.id === bId
          ? {
              ...b,
              vaultCashBalance: Math.max(0, Number((b.vaultCashBalance - input.amount).toFixed(2))),
            }
          : b,
      ),
    };
  }
  if (input.method === "atm" && input.atmId) {
    next = {
      ...next,
      atms: next.atms.map((a) => {
        if (a.id !== input.atmId) return a;
        const cashAvailable = Math.max(0, Number((a.cashAvailable - input.amount).toFixed(2)));
        const status: AtmTerminal["status"] =
          cashAvailable < a.cashCapacity * 0.2 ? "low_cash" : a.status;
        return { ...a, cashAvailable, status };
      }),
    };
  }

  const actor = getActor(next);
  next = {
    ...next,
    withdrawals: [
      {
        id: uid("wdr"),
        transactionId: res.data.id,
        reference: res.data.reference,
        accountId: acct.id,
        method: input.method,
        amount: input.amount,
        currency: acct.currency,
        branchId: input.branchId ?? acct.branchId,
        atmId: input.atmId,
        verifiedBy: actor.name,
        status: "successful",
        createdAt: nowIso(),
      },
      ...next.withdrawals,
    ],
  };

  return {
    ok: true,
    message: `Withdrawal ${res.data.reference} completed.`,
    state: next,
    data: res.data,
  };
}

export function processTransfer(
  state: BankingState,
  input: {
    kind: TransferKind;
    sourceAccountId: string;
    destinationAccountId?: string | undefined;
    beneficiaryId?: string | undefined;
    recipientName: string;
    recipientBank: string;
    recipientAccount: string;
    amount: number;
    description?: string | undefined;
    scheduledFor?: string | undefined;
    recurrenceInterval?: "none" | "weekly" | "monthly" | undefined;
  },
): EngineResult {
  const src = state.accounts.find((a) => a.id === input.sourceAccountId);
  if (!src) return { ok: false, message: "Source account not found.", state };
  if (input.amount > src.dailyTransferLimit) {
    return {
      ok: false,
      message: `Amount exceeds daily transfer limit (${src.currency} ${src.dailyTransferLimit.toLocaleString()}).`,
      state,
    };
  }

  const fee =
    input.kind === "interbank"
      ? state.config.fees.interbankTransferFee
      : input.kind === "international"
        ? state.config.fees.internationalWireFee
        : input.kind === "mobile_money"
          ? state.config.fees.mobileMoneyFee
          : 0;

  // Scheduled future transfer
  if (input.scheduledFor && new Date(input.scheduledFor).getTime() > Date.now() + 60000) {
    const trfId = uid("trf");
    const ref = makeTxRef("SCH");
    const next: BankingState = {
      ...state,
      transfers: [
        {
          id: trfId,
          reference: ref,
          kind: input.kind,
          sourceAccountId: src.id,
          destinationAccountId: input.destinationAccountId,
          beneficiaryId: input.beneficiaryId,
          recipientName: input.recipientName,
          recipientBank: input.recipientBank,
          recipientAccount: input.recipientAccount,
          amount: input.amount,
          fee,
          currency: src.currency,
          status: "scheduled",
          trackingStage: "scheduled",
          scheduledFor: input.scheduledFor,
          recurrenceInterval: input.recurrenceInterval ?? "none",
          createdAt: nowIso(),
        },
        ...state.transfers,
      ],
    };
    return {
      ok: true,
      message: `Scheduled transfer ${ref} created for ${input.scheduledFor}.`,
      state: appendAudit(
        next,
        "TRANSFER_SCHEDULED",
        "transfer",
        ref,
        `Scheduled ${src.currency} ${input.amount} to ${input.recipientName}`,
      ),
    };
  }

  const destAcct = input.destinationAccountId
    ? state.accounts.find((a) => a.id === input.destinationAccountId)
    : state.accounts.find((a) => a.accountNumber === input.recipientAccount);

  if (destAcct && destAcct.id === src.id) {
    return { ok: false, message: "Cannot transfer to the same account.", state };
  }

  const res = postDoubleEntry(state, {
    type: "transfer",
    amount: input.amount,
    fee,
    currency: src.currency,
    sourceAccountId: src.id,
    destinationAccountId: destAcct?.id,
    debitGlCode: "2010-CUSTOMER-DEPOSITS",
    creditGlCode: destAcct ? "2010-CUSTOMER-DEPOSITS" : "1015-CLEARING-SETTLEMENT",
    channel: "web",
    branchId: src.branchId,
    description:
      input.description ||
      `${input.kind} transfer to ${input.recipientName} (${input.recipientAccount})`,
  });
  if (!res.ok || !res.data) return res;

  const next: BankingState = {
    ...res.state,
    transfers: [
      {
        id: uid("trf"),
        transactionId: res.data.id,
        reference: res.data.reference,
        kind: input.kind,
        sourceAccountId: src.id,
        destinationAccountId: destAcct?.id,
        beneficiaryId: input.beneficiaryId,
        recipientName: input.recipientName,
        recipientBank: input.recipientBank,
        recipientAccount: input.recipientAccount,
        amount: input.amount,
        fee,
        currency: src.currency,
        status: "successful",
        trackingStage: "settled",
        recurrenceInterval: input.recurrenceInterval ?? "none",
        createdAt: nowIso(),
      },
      ...res.state.transfers,
    ],
  };

  return { ok: true, message: `Transfer ${res.data.reference} settled.`, state: next };
}

export function reverseTransaction(
  state: BankingState,
  transactionId: string,
  reason: string,
): EngineResult {
  const tx = state.transactions.find((t) => t.id === transactionId);
  if (!tx) return { ok: false, message: "Transaction not found.", state };
  if (tx.status !== "successful") {
    return {
      ok: false,
      message: `Only successful transactions can be reversed (current: ${tx.status}).`,
      state,
    };
  }

  // Flip source and destination to create an immutable contra double-entry posting
  const res = postDoubleEntry(state, {
    type: "reversal",
    amount: tx.amount,
    currency: tx.currency,
    sourceAccountId: tx.destinationAccountId,
    destinationAccountId: tx.sourceAccountId,
    debitGlCode: tx.destinationAccountId ? "2010-CUSTOMER-DEPOSITS" : "1015-CLEARING-SETTLEMENT",
    creditGlCode: tx.sourceAccountId ? "2010-CUSTOMER-DEPOSITS" : "1015-CLEARING-SETTLEMENT",
    channel: "branch",
    description: `Reversal of ${tx.reference}: ${reason || "Authorized reversal"}`,
  });
  if (!res.ok) return res;

  const next: BankingState = {
    ...res.state,
    transactions: res.state.transactions.map((t) =>
      t.id === tx.id ? { ...t, status: "reversed" } : t,
    ),
    deposits: res.state.deposits.map((d) =>
      d.transactionId === tx.id ? { ...d, status: "reversed" } : d,
    ),
    withdrawals: res.state.withdrawals.map((w) =>
      w.transactionId === tx.id ? { ...w, status: "reversed" } : w,
    ),
    transfers: res.state.transfers.map((tr) =>
      tr.transactionId === tx.id ? { ...tr, status: "reversed", trackingStage: "reversed" } : tr,
    ),
  };

  return {
    ok: true,
    message: `Transaction ${tx.reference} reversed via contra entry.`,
    state: next,
  };
}

export function reconcileLedger(state: BankingState) {
  const byCurrency: Record<string, { debits: number; credits: number; balanced: boolean }> = {};
  for (const e of state.ledgerEntries) {
    const bucket =
      byCurrency[e.currency] ??
      (byCurrency[e.currency] = { debits: 0, credits: 0, balanced: true });
    if (e.direction === "debit") bucket.debits += e.amount;
    else bucket.credits += e.amount;
  }
  for (const bucket of Object.values(byCurrency)) {
    bucket.debits = Number(bucket.debits.toFixed(2));
    bucket.credits = Number(bucket.credits.toFixed(2));
    bucket.balanced = Math.abs(bucket.debits - bucket.credits) < 0.01;
  }

  const accountDiscrepancies = state.accounts.map((a) => {
    const entries = state.ledgerEntries.filter((e) => e.accountId === a.id);
    const ledgerBal = Number(
      entries
        .reduce((sum, e) => sum + (e.direction === "credit" ? e.amount : -e.amount), 0)
        .toFixed(2),
    );
    const diff = Number((a.currentBalance - ledgerBal).toFixed(2));
    return {
      accountNumber: a.accountNumber,
      currency: a.currency,
      accountBalance: a.currentBalance,
      ledgerBalance: ledgerBal,
      diff,
      matched: Math.abs(diff) < 0.01,
    };
  });

  return {
    byCurrency,
    accountDiscrepancies,
    allBalanced:
      Object.values(byCurrency).every((v) => v.balanced) &&
      accountDiscrepancies.every((d) => d.matched),
  };
}

// ============================================================================
// 3. CARD MANAGEMENT
// ============================================================================
export function applyOrIssueCard(
  state: BankingState,
  input: {
    accountId: string;
    cardType: BankCard["cardType"];
    dailyLimit: number;
    atmLimit: number;
    instantVirtual?: boolean | undefined;
  },
): EngineResult<BankCard> {
  const acct = state.accounts.find((a) => a.id === input.accountId);
  if (!acct) return { ok: false, message: "Account not found.", state };
  const cust = state.customers.find((c) => c.id === acct.customerId);
  if (!cust) return { ok: false, message: "Customer not found.", state };

  const last4 = String(Math.floor(1000 + Math.random() * 8999));
  const bin = input.cardType === "virtual" ? "5412" : input.cardType === "credit" ? "4916" : "4532";
  const card: BankCard = {
    id: uid("card"),
    accountId: acct.id,
    customerId: cust.id,
    cardType: input.cardType,
    maskedPan: `${bin} •••• •••• ${last4}`,
    last4,
    cardholderName: cust.fullName.toUpperCase(),
    expiryMonth: new Date().getMonth() + 1,
    expiryYear: new Date().getFullYear() + (input.cardType === "virtual" ? 2 : 4),
    pinHash: "1234",
    dailyLimit: input.dailyLimit,
    atmLimit: input.cardType === "virtual" ? 0 : input.atmLimit,
    spentToday: 0,
    status: input.instantVirtual || input.cardType === "virtual" ? "active" : "requested",
    createdAt: nowIso(),
  };

  const next = appendAudit(
    { ...state, cards: [card, ...state.cards] },
    "CARD_CREATED",
    "card",
    card.last4,
    `Created ${card.cardType} card ending ${card.last4}`,
  );
  return {
    ok: true,
    message: `${card.cardType.toUpperCase()} card ending ${last4} ${card.status}.`,
    state: next,
    data: card,
  };
}

export function processCardPurchase(
  state: BankingState,
  cardId: string,
  merchant: string,
  amount: number,
): EngineResult {
  const card = state.cards.find((c) => c.id === cardId);
  if (!card) return { ok: false, message: "Card not found.", state };
  if (card.status !== "active") return { ok: false, message: `Card is ${card.status}.`, state };
  if (card.spentToday + amount > card.dailyLimit) {
    return { ok: false, message: `Exceeds card daily limit ($${card.dailyLimit}).`, state };
  }
  const acct = state.accounts.find((a) => a.id === card.accountId);
  if (!acct) return { ok: false, message: "Linked account not found.", state };

  const res = postDoubleEntry(state, {
    type: "card_purchase",
    amount,
    currency: acct.currency,
    sourceAccountId: acct.id,
    debitGlCode: "2010-CUSTOMER-DEPOSITS",
    creditGlCode: "1018-CARD-NETWORK-SETTLEMENT",
    channel: "api",
    description: `Card ****${card.last4} purchase at ${merchant}`,
  });
  if (!res.ok) return res;

  const cards = res.state.cards.map((c) =>
    c.id === card.id ? { ...c, spentToday: Number((c.spentToday + amount).toFixed(2)) } : c,
  );
  return {
    ok: true,
    message: `Card purchase of ${acct.currency} ${amount.toFixed(2)} at ${merchant} approved.`,
    state: { ...res.state, cards },
  };
}

// ============================================================================
// 4. LOAN MANAGEMENT
// ============================================================================
export function evaluateCreditScore(state: BankingState, customerId: string) {
  const cust = state.customers.find((c) => c.id === customerId);
  const custAccts = state.accounts.filter(
    (a) => a.customerId === customerId && a.status === "active",
  );
  const totalBalance = custAccts.reduce((s, a) => s + a.currentBalance, 0);
  const overdueLoans = state.loans.filter(
    (l) => l.customerId === customerId && l.status === "overdue",
  ).length;

  let score = 640;
  if (cust?.kycStatus === "verified") score += 45;
  if (cust?.classification === "vip") score += 40;
  if (totalBalance >= 50000) score += 60;
  else if (totalBalance >= 10000) score += 30;
  score -= overdueLoans * 85;
  score = Math.max(300, Math.min(850, score));

  const maxEligible = Math.max(5000, Math.round(totalBalance * 1.5 + (score - 550) * 100));
  return {
    score,
    eligible: score >= 620 && cust?.status === "active",
    maxEligible,
    tier:
      score >= 750
        ? "Prime"
        : score >= 680
          ? "Standard"
          : score >= 620
            ? "Near-Prime"
            : "High-Risk",
  };
}

export function applyForLoan(
  state: BankingState,
  input: {
    customerId: string;
    disbursementAccountId: string;
    principalAmount: number;
    termMonths: number;
    purpose: string;
  },
): EngineResult<Loan> {
  const assessment = evaluateCreditScore(state, input.customerId);
  const cust = state.customers.find((c) => c.id === input.customerId);
  const apr =
    cust?.classification === "business"
      ? state.config.interestRates.businessLoanApr
      : state.config.interestRates.personalLoanApr;
  const { monthlyPayment } = buildAmortizationSchedule(
    input.principalAmount,
    apr,
    input.termMonths,
    nowIso(),
  );

  const loan: Loan = {
    id: uid("loan"),
    loanNumber: `LN-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 8999)}`,
    customerId: input.customerId,
    disbursementAccountId: input.disbursementAccountId,
    principalAmount: input.principalAmount,
    interestRateApr: apr,
    termMonths: input.termMonths,
    monthlyPayment,
    outstandingBalance: input.principalAmount,
    creditScore: assessment.score,
    purpose: input.purpose,
    status: "applied",
    schedule: [],
    createdAt: nowIso(),
  };

  const next = appendAudit(
    { ...state, loans: [loan, ...state.loans] },
    "LOAN_APPLIED",
    "loan",
    loan.loanNumber,
    `Applied for $${loan.principalAmount.toLocaleString()} (${loan.termMonths}m @ ${apr}% APR, Score ${assessment.score})`,
  );
  return {
    ok: true,
    message: `Loan application ${loan.loanNumber} submitted (Credit Score: ${assessment.score}).`,
    state: next,
    data: loan,
  };
}

export function disburseLoan(state: BankingState, loanId: string): EngineResult {
  const loan = state.loans.find((l) => l.id === loanId);
  if (!loan) return { ok: false, message: "Loan not found.", state };
  if (loan.status !== "approved")
    return { ok: false, message: "Loan must be approved before disbursement.", state };

  const acct = state.accounts.find((a) => a.id === loan.disbursementAccountId);
  if (!acct) return { ok: false, message: "Disbursement account not found.", state };

  const res = postDoubleEntry(state, {
    type: "loan_disbursement",
    amount: loan.principalAmount,
    currency: acct.currency,
    destinationAccountId: acct.id,
    debitGlCode: "1200-LOANS-RECEIVABLE",
    creditGlCode: "2010-CUSTOMER-DEPOSITS",
    channel: "branch",
    description: `Loan disbursement ${loan.loanNumber}`,
  });
  if (!res.ok) return res;

  const { monthlyPayment, schedule } = buildAmortizationSchedule(
    loan.principalAmount,
    loan.interestRateApr,
    loan.termMonths,
    nowIso(),
  );

  const loans = res.state.loans.map((l) =>
    l.id === loan.id
      ? { ...l, status: "active" as const, disbursedAt: nowIso(), monthlyPayment, schedule }
      : l,
  );
  return {
    ok: true,
    message: `Loan ${loan.loanNumber} disbursed to ${acct.accountNumber}.`,
    state: { ...res.state, loans },
  };
}

export function recordLoanRepayment(state: BankingState, loanId: string): EngineResult {
  const loan = state.loans.find((l) => l.id === loanId);
  if (!loan) return { ok: false, message: "Loan not found.", state };
  const nextInst = loan.schedule.find((s) => s.status !== "paid");
  if (!nextInst) return { ok: false, message: "Loan is already fully repaid.", state };

  const acct = state.accounts.find((a) => a.id === loan.disbursementAccountId);
  if (!acct) return { ok: false, message: "Repayment account not found.", state };

  const res = postDoubleEntry(state, {
    type: "loan_repayment",
    amount: nextInst.totalDue,
    currency: acct.currency,
    sourceAccountId: acct.id,
    debitGlCode: "2010-CUSTOMER-DEPOSITS",
    creditGlCode: "1200-LOANS-RECEIVABLE",
    channel: "web",
    description: `Loan ${loan.loanNumber} installment #${nextInst.installmentNumber}`,
  });
  if (!res.ok) return res;

  const updatedSchedule = loan.schedule.map((s) =>
    s.installmentNumber === nextInst.installmentNumber
      ? { ...s, amountPaid: s.totalDue, status: "paid" as const, paidAt: nowIso() }
      : s,
  );
  const newOutstanding = Math.max(
    0,
    Number((loan.outstandingBalance - nextInst.principalPortion).toFixed(2)),
  );
  const allPaid = updatedSchedule.every((s) => s.status === "paid");
  const hasOverdue = updatedSchedule.some((s) => s.status === "overdue");

  const loans = res.state.loans.map((l) =>
    l.id === loan.id
      ? {
          ...l,
          schedule: updatedSchedule,
          outstandingBalance: allPaid ? 0 : newOutstanding,
          status: allPaid
            ? ("closed" as const)
            : hasOverdue
              ? ("overdue" as const)
              : ("active" as const),
        }
      : l,
  );

  return {
    ok: true,
    message: allPaid
      ? `Final installment paid! Loan ${loan.loanNumber} is now closed.`
      : `Installment #${nextInst.installmentNumber} paid ($${nextInst.totalDue.toFixed(2)}).`,
    state: { ...res.state, loans },
  };
}

// ============================================================================
// 5. BILL PAYMENTS & SAVINGS / INVESTMENTS
// ============================================================================
export function payBill(
  state: BankingState,
  input: {
    accountId: string;
    category: BillCategory;
    billerName: string;
    customerReference: string;
    amount: number;
    isRecurring?: boolean | undefined;
    recurrenceInterval?: "monthly" | "quarterly" | undefined;
  },
): EngineResult {
  const acct = state.accounts.find((a) => a.id === input.accountId);
  if (!acct) return { ok: false, message: "Account not found.", state };

  const res = postDoubleEntry(state, {
    type: "bill_payment",
    amount: input.amount,
    currency: acct.currency,
    sourceAccountId: acct.id,
    debitGlCode: "2010-CUSTOMER-DEPOSITS",
    creditGlCode: "2050-BILLER-PAYABLES",
    channel: "web",
    description: `Bill payment: ${input.billerName} (${input.category}) Ref ${input.customerReference}`,
  });
  if (!res.ok || !res.data) return res;

  const next: BankingState = {
    ...res.state,
    billPayments: [
      {
        id: uid("bill"),
        transactionId: res.data.id,
        reference: res.data.reference,
        accountId: acct.id,
        category: input.category,
        billerName: input.billerName,
        customerReference: input.customerReference,
        amount: input.amount,
        currency: acct.currency,
        isRecurring: !!input.isRecurring,
        recurrenceInterval: input.recurrenceInterval,
        nextRunDate: input.isRecurring
          ? new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10)
          : undefined,
        status: "paid",
        createdAt: nowIso(),
      },
      ...res.state.billPayments,
    ],
  };
  return { ok: true, message: `Bill paid (${res.data.reference}).`, state: next };
}

export function createSavingsProduct(
  state: BankingState,
  input: {
    customerId: string;
    fundingAccountId: string;
    kind: SavingsInvestment["kind"];
    name: string;
    principal: number;
    termMonths?: number | undefined;
    autoSaveAmount?: number | undefined;
  },
): EngineResult {
  const acct = state.accounts.find((a) => a.id === input.fundingAccountId);
  if (!acct) return { ok: false, message: "Funding account not found.", state };

  const res = postDoubleEntry(state, {
    type: "transfer",
    amount: input.principal,
    currency: acct.currency,
    sourceAccountId: acct.id,
    debitGlCode: "2010-CUSTOMER-DEPOSITS",
    creditGlCode: "2030-SAVINGS-INVESTMENT-POOL",
    channel: "web",
    description: `Funded ${input.kind.replace("_", " ")}: ${input.name}`,
  });
  if (!res.ok) return res;

  const apy =
    input.kind === "fixed_deposit"
      ? state.config.interestRates.fixedDepositApy
      : input.kind === "investment"
        ? state.config.interestRates.investmentApy
        : state.config.interestRates.savingsApy;

  const prod: SavingsInvestment = {
    id: uid("sav"),
    customerId: input.customerId,
    fundingAccountId: acct.id,
    kind: input.kind,
    name: input.name,
    principal: input.principal,
    accruedInterest: 0,
    apy,
    autoSaveAmount: input.autoSaveAmount ?? 0,
    maturityDate: input.termMonths
      ? new Date(Date.now() + input.termMonths * 30 * 86400000).toISOString().slice(0, 10)
      : undefined,
    earlyWithdrawalPenaltyPct:
      input.kind === "fixed_deposit" ? 2.0 : input.kind === "investment" ? 1.0 : 0,
    status: "active",
    createdAt: nowIso(),
  };

  return {
    ok: true,
    message: `${prod.name} opened at ${apy}% APY.`,
    state: { ...res.state, savingsProducts: [prod, ...res.state.savingsProducts] },
  };
}

export function creditSavingsInterest(state: BankingState, productId: string): EngineResult {
  const prod = state.savingsProducts.find((p) => p.id === productId);
  if (!prod || prod.status !== "active")
    return { ok: false, message: "Active product not found.", state };
  const acct = state.accounts.find((a) => a.id === prod.fundingAccountId);
  if (!acct) return { ok: false, message: "Funding account not found.", state };

  const monthlyInterest = Number(((prod.principal * (prod.apy / 100)) / 12).toFixed(2));
  const res = postDoubleEntry(state, {
    type: "interest_credit",
    amount: monthlyInterest,
    currency: acct.currency,
    destinationAccountId: acct.id,
    debitGlCode: "5010-INTEREST-EXPENSE",
    creditGlCode: "2010-CUSTOMER-DEPOSITS",
    channel: "api",
    description: `Monthly interest payout for ${prod.name}`,
  });
  if (!res.ok) return res;

  const savingsProducts = res.state.savingsProducts.map((p) =>
    p.id === prod.id
      ? { ...p, accruedInterest: Number((p.accruedInterest + monthlyInterest).toFixed(2)) }
      : p,
  );
  return {
    ok: true,
    message: `Credited ${acct.currency} ${monthlyInterest.toFixed(2)} interest to ${acct.accountNumber}.`,
    state: { ...res.state, savingsProducts },
  };
}

export function earlyWithdrawSavings(state: BankingState, productId: string): EngineResult {
  const prod = state.savingsProducts.find((p) => p.id === productId);
  if (!prod || prod.status !== "active")
    return { ok: false, message: "Active product not found.", state };
  const acct = state.accounts.find((a) => a.id === prod.fundingAccountId);
  if (!acct) return { ok: false, message: "Funding account not found.", state };

  const penalty = Number((prod.principal * (prod.earlyWithdrawalPenaltyPct / 100)).toFixed(2));
  const payout = Number((prod.principal - penalty).toFixed(2));

  const res = postDoubleEntry(state, {
    type: "deposit",
    amount: payout,
    currency: acct.currency,
    destinationAccountId: acct.id,
    debitGlCode: "2030-SAVINGS-INVESTMENT-POOL",
    creditGlCode: "2010-CUSTOMER-DEPOSITS",
    channel: "web",
    description: `Early withdrawal from ${prod.name} (Penalty: ${penalty.toFixed(2)})`,
  });
  if (!res.ok) return res;

  const savingsProducts = res.state.savingsProducts.map((p) =>
    p.id === prod.id ? { ...p, status: "withdrawn_early" as const } : p,
  );
  return {
    ok: true,
    message: `Withdrawn ${acct.currency} ${payout.toFixed(2)} (penalty ${penalty.toFixed(2)}).`,
    state: { ...res.state, savingsProducts },
  };
}

// ============================================================================
// 6. FOREIGN EXCHANGE
// ============================================================================
export function convertCurrency(
  state: BankingState,
  input: {
    sourceAccountId: string;
    destinationAccountId?: string | undefined;
    toCurrency: string;
    amount: number;
  },
): EngineResult {
  const src = state.accounts.find((a) => a.id === input.sourceAccountId);
  if (!src) return { ok: false, message: "Source account not found.", state };

  const rateObj = state.exchangeRates.find(
    (r) => r.base === src.currency && r.quote === input.toCurrency,
  );
  if (!rateObj) {
    return {
      ok: false,
      message: `No exchange rate configured for ${src.currency}/${input.toCurrency}.`,
      state,
    };
  }

  const fee = Number((input.amount * (state.config.fees.fxSpreadPct / 100)).toFixed(2));
  const converted = Number((input.amount * rateObj.rate).toFixed(2));

  const res = postDoubleEntry(state, {
    type: "fx_conversion",
    amount: input.amount,
    fee,
    currency: src.currency,
    sourceAccountId: src.id,
    debitGlCode: "2010-CUSTOMER-DEPOSITS",
    creditGlCode: "1020-FX-NOSTRO",
    channel: "web",
    description: `FX Convert ${src.currency} ${input.amount.toFixed(2)} -> ${input.toCurrency} ${converted.toFixed(2)} @ ${rateObj.rate}`,
  });
  if (!res.ok || !res.data) return res;

  let next = res.state;
  if (input.destinationAccountId) {
    const dest = next.accounts.find(
      (a) => a.id === input.destinationAccountId && a.currency === input.toCurrency,
    );
    if (dest) {
      const creditRes = postDoubleEntry(next, {
        type: "fx_conversion",
        amount: converted,
        currency: input.toCurrency,
        destinationAccountId: dest.id,
        debitGlCode: "1020-FX-NOSTRO",
        creditGlCode: "2010-CUSTOMER-DEPOSITS",
        channel: "web",
        description: `FX Settlement credit from ${src.accountNumber}`,
      });
      if (creditRes.ok) next = creditRes.state;
    }
  }

  next = {
    ...next,
    fxConversions: [
      {
        id: uid("fxc"),
        transactionId: res.data.id,
        reference: res.data.reference,
        sourceAccountId: src.id,
        destinationAccountId: input.destinationAccountId,
        fromCurrency: src.currency,
        toCurrency: input.toCurrency,
        sourceAmount: input.amount,
        convertedAmount: converted,
        rateApplied: rateObj.rate,
        feeAmount: fee,
        createdAt: nowIso(),
      },
      ...next.fxConversions,
    ],
  };

  return {
    ok: true,
    message: `Converted ${src.currency} ${input.amount.toFixed(2)} to ${input.toCurrency} ${converted.toFixed(2)} (fee ${fee.toFixed(2)}).`,
    state: next,
  };
}

// ============================================================================
// 7. FINANCIAL REPORTING ENGINE (All 12 Reports from Section 15)
// ============================================================================
export function computeFinancialReports(state: BankingState) {
  const settled = state.transactions.filter((t) => t.status === "successful");
  const totalDeposits = settled
    .filter((t) => t.type === "deposit")
    .reduce((s, t) => s + t.amount, 0);
  const totalWithdrawals = settled
    .filter((t) => t.type === "withdrawal")
    .reduce((s, t) => s + t.amount, 0);
  const totalTransfers = settled
    .filter((t) => t.type === "transfer")
    .reduce((s, t) => s + t.amount, 0);
  const totalBillPayments = settled
    .filter((t) => t.type === "bill_payment")
    .reduce((s, t) => s + t.amount, 0);
  const feeRevenue = settled.reduce((s, t) => s + t.fee, 0);
  const loanInterestRevenue = state.loans.reduce(
    (s, l) =>
      s + l.schedule.filter((i) => i.status === "paid").reduce((a, b) => a + b.interestPortion, 0),
    0,
  );
  const totalRevenue = Number((feeRevenue + loanInterestRevenue).toFixed(2));
  const interestExpense = state.savingsProducts.reduce((s, p) => s + p.accruedInterest, 0);
  const totalExpenses = Number(
    (state.config.operationalExpensesMonthly + interestExpense).toFixed(2),
  );
  const netProfit = Number((totalRevenue - totalExpenses).toFixed(2));
  const netCashFlow = Number((totalDeposits - totalWithdrawals).toFixed(2));
  const totalLoanPortfolio = state.loans
    .filter((l) => ["active", "overdue", "restructured"].includes(l.status))
    .reduce((s, l) => s + l.outstandingBalance, 0);

  const branchPerformance = state.branches.map((b) => {
    const bAccts = state.accounts.filter((a) => a.branchId === b.id);
    const bTx = settled.filter((t) => t.branchId === b.id);
    return {
      branchCode: b.branchCode,
      name: b.name,
      customers: state.customers.filter((c) => c.branchId === b.id).length,
      accounts: bAccts.length,
      depositsVolume: bAccts.reduce((s, a) => s + a.currentBalance, 0),
      vaultCash: b.vaultCashBalance,
      txCount: bTx.length,
    };
  });

  return {
    totalDeposits: Number(totalDeposits.toFixed(2)),
    totalWithdrawals: Number(totalWithdrawals.toFixed(2)),
    totalTransfers: Number(totalTransfers.toFixed(2)),
    totalBillPayments: Number(totalBillPayments.toFixed(2)),
    feeRevenue: Number(feeRevenue.toFixed(2)),
    loanInterestRevenue: Number(loanInterestRevenue.toFixed(2)),
    totalRevenue,
    interestExpense: Number(interestExpense.toFixed(2)),
    totalExpenses,
    netProfit,
    netCashFlow,
    totalLoanPortfolio: Number(totalLoanPortfolio.toFixed(2)),
    totalCustomers: state.customers.length,
    verifiedKycCount: state.customers.filter((c) => c.kycStatus === "verified").length,
    branchPerformance,
  };
}

// Helpers for customer / kyc / status updates
export function updateCustomerRecord(
  state: BankingState,
  customerId: string,
  patch: Partial<
    Pick<
      Customer,
      | "fullName"
      | "phone"
      | "address"
      | "country"
      | "classification"
      | "status"
      | "kycStatus"
      | "kycDocumentType"
      | "kycDocumentNumber"
      | "lowBalanceThreshold"
      | "notificationPrefs"
      | "cddRiskScore"
      | "cddRiskTier"
    >
  >,
  auditAction = "CUSTOMER_UPDATED",
): EngineResult {
  const exists = state.customers.find((c) => c.id === customerId);
  if (!exists) return { ok: false, message: "Customer not found.", state };
  const customers = state.customers.map((c) =>
    c.id === customerId
      ? {
          ...c,
          ...patch,
          kycVerifiedAt: patch.kycStatus === "verified" ? nowIso() : c.kycVerifiedAt,
        }
      : c,
  );
  const next = appendAudit(
    { ...state, customers },
    auditAction,
    "customer",
    exists.customerNumber,
    `Updated customer ${exists.fullName}`,
  );
  return { ok: true, message: `Customer ${exists.customerNumber} updated.`, state: next };
}

export function submitRefundClaim(
  state: BankingState,
  input: {
    customerId: string;
    payoutAccountId: string;
    disputedTransactionId?: string | undefined;
    claimType: RefundClaimType;
    amountLost: number;
    incidentDate: string;
    paymentRail: string;
    counterpartyName: string;
    externalReference?: string | undefined;
    evidenceSummary: string;
  },
): EngineResult<RefundClaim> {
  const customer = state.customers.find((item) => item.id === input.customerId);
  const account = state.accounts.find((item) => item.id === input.payoutAccountId);
  const actor = getActor(state);
  if (!hasPermission(actor.role, "refunds.submit", state.rolePermissions)) {
    return { ok: false, message: "You are not allowed to submit refund claims.", state };
  }
  if (!customer || !account)
    return { ok: false, message: "Customer or payout account not found.", state };
  if (actor.role === "customer" && customer.userId !== actor.id) {
    return {
      ok: false,
      message: "You can only submit claims for your own customer profile.",
      state,
    };
  }
  if (
    account.status !== "active" ||
    (account.customerId !== customer.id && account.jointHolderCustomerId !== customer.id)
  ) {
    return {
      ok: false,
      message: "Choose an active account owned by this customer for the payout.",
      state,
    };
  }
  if (!Number.isFinite(input.amountLost) || input.amountLost <= 0) {
    return { ok: false, message: "Claim amount must be greater than zero.", state };
  }
  if (!input.incidentDate || input.incidentDate > nowIso().slice(0, 10)) {
    return { ok: false, message: "Enter a valid incident date that is not in the future.", state };
  }
  if (
    !input.paymentRail.trim() ||
    !input.counterpartyName.trim() ||
    !input.evidenceSummary.trim()
  ) {
    return {
      ok: false,
      message: "Payment method, counterparty, and incident details are required.",
      state,
    };
  }
  const linkedTransaction = input.disputedTransactionId
    ? state.transactions.find((item) => item.id === input.disputedTransactionId)
    : undefined;
  if (input.disputedTransactionId && !linkedTransaction) {
    return { ok: false, message: "The selected transaction could not be found.", state };
  }
  if (
    linkedTransaction &&
    ![linkedTransaction.sourceAccountId, linkedTransaction.destinationAccountId].some((id) =>
      state.accounts.some(
        (item) =>
          item.id === id &&
          (item.customerId === customer.id || item.jointHolderCustomerId === customer.id),
      ),
    )
  ) {
    return {
      ok: false,
      message: "The selected transaction does not belong to this customer.",
      state,
    };
  }
  if (linkedTransaction && input.amountLost > linkedTransaction.amount) {
    return {
      ok: false,
      message: "Claim amount cannot exceed the linked transaction amount.",
      state,
    };
  }
  if (linkedTransaction && linkedTransaction.currency !== account.currency) {
    return {
      ok: false,
      message: "Choose a payout account in the same currency as the linked transaction.",
      state,
    };
  }

  const ts = nowIso();
  const claim: RefundClaim = {
    id: uid("claim"),
    claimNumber: makeTxRef("CLM"),
    customerId: customer.id,
    payoutAccountId: account.id,
    disputedTransactionId: linkedTransaction?.id,
    claimType: input.claimType,
    stage: "submitted",
    amountLost: Number(input.amountLost.toFixed(2)),
    amountRefunded: 0,
    currency: account.currency,
    incidentDate: input.incidentDate,
    paymentRail: input.paymentRail.trim(),
    counterpartyName: input.counterpartyName.trim(),
    externalReference: input.externalReference?.trim() || undefined,
    evidenceSummary: input.evidenceSummary.trim(),
    updates: [
      {
        id: uid("clmu"),
        stage: "submitted",
        title: "Claim received",
        notes: "Your claim has been registered and is awaiting review.",
        authorName: "System Intake",
        createdAt: ts,
      },
    ],
    createdAt: ts,
    updatedAt: ts,
  };
  let next = { ...state, refundClaims: [claim, ...state.refundClaims] };
  next = appendAudit(
    next,
    "REFUND_CLAIM_SUBMITTED",
    "refund_claim",
    claim.claimNumber,
    `${claim.claimType}: ${claim.currency} ${claim.amountLost.toFixed(2)}`,
  );
  next = pushNotification(
    next,
    customer.userId,
    "system",
    "in_app",
    `Refund claim ${claim.claimNumber} received`,
    "We have received your refund claim and will update its progress here.",
  );
  return {
    ok: true,
    message: `Refund claim ${claim.claimNumber} submitted.`,
    state: next,
    data: claim,
  };
}

export function updateRefundClaimStage(
  state: BankingState,
  claimId: string,
  stage: RefundStage,
  notes: string,
): EngineResult<RefundClaim> {
  const claim = state.refundClaims.find((item) => item.id === claimId);
  if (!claim) return { ok: false, message: "Refund claim not found.", state };
  const actor = getActor(state);
  if (
    !hasPermission(actor.role, "refunds.manage", state.rolePermissions) &&
    !hasPermission(actor.role, "refunds.approve", state.rolePermissions)
  ) {
    return { ok: false, message: "You are not allowed to update claim status.", state };
  }
  if (stage === "submitted" || stage === "refunded") {
    return {
      ok: false,
      message: "Choose a review status; refunded claims must use the payout action.",
      state,
    };
  }
  if (["refunded", "declined", "closed"].includes(claim.stage)) {
    return { ok: false, message: "This claim is already resolved and cannot be changed.", state };
  }
  if (!notes.trim())
    return { ok: false, message: "Add a note explaining this status update.", state };

  const ts = nowIso();
  const updatedClaim: RefundClaim = {
    ...claim,
    stage,
    declineReason: stage === "declined" ? notes.trim() : claim.declineReason,
    updates: [
      ...claim.updates,
      {
        id: uid("clmu"),
        stage,
        title: `Claim ${stage.replaceAll("_", " ")}`,
        notes: notes.trim(),
        authorName: actor.name,
        createdAt: ts,
      },
    ],
    updatedAt: ts,
  };
  let next = {
    ...state,
    refundClaims: state.refundClaims.map((item) => (item.id === claimId ? updatedClaim : item)),
  };
  const customer = next.customers.find((item) => item.id === claim.customerId);
  if (customer) {
    next = pushNotification(
      next,
      customer.userId,
      "system",
      "in_app",
      `Claim ${claim.claimNumber} updated`,
      `Your claim is now ${stage.replaceAll("_", " ")}.`,
    );
  }
  next = appendAudit(
    next,
    "REFUND_CLAIM_STAGE_UPDATED",
    "refund_claim",
    claim.claimNumber,
    `${claim.stage} -> ${stage}: ${notes.trim()}`,
  );
  return {
    ok: true,
    message: `Claim ${claim.claimNumber} moved to ${stage.replaceAll("_", " ")}.`,
    state: next,
    data: updatedClaim,
  };
}

export function processRefundPayout(
  state: BankingState,
  claimId: string,
  amount: number,
): EngineResult<RefundClaim> {
  const claim = state.refundClaims.find((item) => item.id === claimId);
  if (!claim) return { ok: false, message: "Refund claim not found.", state };
  const actor = getActor(state);
  if (!hasPermission(actor.role, "refunds.approve", state.rolePermissions)) {
    return { ok: false, message: "You are not allowed to issue refund payouts.", state };
  }
  if (["declined", "closed", "refunded"].includes(claim.stage)) {
    return { ok: false, message: "This claim is not eligible for another payout.", state };
  }
  const remaining = Number((claim.amountLost - claim.amountRefunded).toFixed(2));
  if (!Number.isFinite(amount) || amount <= 0 || amount > remaining) {
    return {
      ok: false,
      message: `Payout must be greater than zero and no more than ${claim.currency} ${remaining.toFixed(2)}.`,
      state,
    };
  }
  const account = state.accounts.find((item) => item.id === claim.payoutAccountId);
  if (!account || account.status !== "active" || account.currency !== claim.currency) {
    return {
      ok: false,
      message: "The claim payout account is unavailable or has a different currency.",
      state,
    };
  }
  const payout = Number(amount.toFixed(2));
  const posted = postDoubleEntry(state, {
    type: "refund_payout",
    amount: payout,
    currency: claim.currency,
    destinationAccountId: account.id,
    debitGlCode: "5090-REFUND-RECOVERY-EXPENSE",
    creditGlCode: "2010-CUSTOMER-DEPOSITS",
    channel: "web",
    idempotencyKey: `refund:${claim.id}:${Number((claim.amountRefunded + payout).toFixed(2))}`,
    description: `Refund payout for claim ${claim.claimNumber}`,
    metadata: { refundClaimId: claim.id, claimNumber: claim.claimNumber },
  });
  if (!posted.ok || !posted.data) return posted;

  const totalRefunded = Number((claim.amountRefunded + payout).toFixed(2));
  const stage: RefundStage = totalRefunded >= claim.amountLost ? "refunded" : "negotiation";
  const ts = nowIso();
  const updatedClaim: RefundClaim = {
    ...claim,
    amountRefunded: totalRefunded,
    stage,
    payoutTransactionId: posted.data.id,
    updates: [
      ...claim.updates,
      {
        id: uid("clmu"),
        stage,
        title: `Refund payout posted: ${claim.currency} ${payout.toFixed(2)}`,
        notes: `Ledger transaction ${posted.data.reference} credited to account ${account.accountNumber}.`,
        authorName: actor.name,
        createdAt: ts,
      },
    ],
    updatedAt: ts,
  };
  let next = {
    ...posted.state,
    refundClaims: posted.state.refundClaims.map((item) =>
      item.id === claimId ? updatedClaim : item,
    ),
  };
  const customer = next.customers.find((item) => item.id === claim.customerId);
  if (customer) {
    next = pushNotification(
      next,
      customer.userId,
      "transaction",
      "in_app",
      `Refund paid: ${claim.claimNumber}`,
      `${claim.currency} ${payout.toFixed(2)} was credited to account ${account.accountNumber}.`,
    );
  }
  next = appendAudit(
    next,
    "REFUND_PAYOUT_POSTED",
    "refund_claim",
    claim.claimNumber,
    `${claim.currency} ${payout.toFixed(2)}; transaction ${posted.data.reference}`,
  );
  return {
    ok: true,
    message: `${claim.currency} ${payout.toFixed(2)} refund posted to ${account.accountNumber}.`,
    state: next,
    data: updatedClaim,
  };
}
