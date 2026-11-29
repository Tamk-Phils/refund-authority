import type { BankingRole, PortalId } from "./types";

export interface RoleDefinition {
  code: BankingRole;
  label: string;
  description: string;
  portals: PortalId[];
}

export const ROLE_DEFINITIONS: Record<BankingRole, RoleDefinition> = {
  super_admin: {
    code: "super_admin",
    label: "Super Administrator",
    description:
      "Controls the entire banking platform, configurations, and administrator accounts.",
    portals: ["customer", "staff", "admin", "management"],
  },
  bank_admin: {
    code: "bank_admin",
    label: "Bank Administrator",
    description: "Manages customers, employees, accounts, and banking operations.",
    portals: ["staff", "admin", "management"],
  },
  branch_manager: {
    code: "branch_manager",
    label: "Branch Manager",
    description: "Supervises branch activities, vault cash, and approves authorized operations.",
    portals: ["staff", "management"],
  },
  teller: {
    code: "teller",
    label: "Teller / Cashier",
    description: "Processes deposits, withdrawals, and counter transactions.",
    portals: ["staff"],
  },
  loan_officer: {
    code: "loan_officer",
    label: "Loan Officer",
    description: "Reviews, scores, approves, rejects, and restructures loan applications.",
    portals: ["staff"],
  },
  accountant: {
    code: "accountant",
    label: "Accountant",
    description: "Manages financial records, double-entry ledger reconciliation, and reports.",
    portals: ["management", "staff"],
  },
  auditor: {
    code: "auditor",
    label: "Auditor",
    description:
      "Reviews financial activities, audit trails, fraud alerts, and compliance records.",
    portals: ["management", "admin"],
  },
  customer: {
    code: "customer",
    label: "Customer",
    description: "Manages personal accounts and performs authorized self-service transactions.",
    portals: ["customer"],
  },
};

export const ALL_PERMISSIONS = [
  "customers.view",
  "customers.manage",
  "kyc.verify",
  "accounts.view",
  "accounts.manage",
  "deposits.process",
  "deposits.reverse",
  "withdrawals.process",
  "withdrawals.reverse",
  "transfers.execute",
  "transfers.reverse",
  "transactions.reconcile",
  "cards.manage",
  "loans.apply",
  "loans.approve",
  "loans.disburse",
  "bills.pay",
  "savings.manage",
  "fx.trade",
  "fx.manage_rates",
  "atm.manage",
  "branches.manage",
  "employees.manage",
  "fraud.manage",
  "compliance.report",
  "reports.view",
  "admin.config",
  "admin.backup",
  "audit.view",
  "refunds.submit",
  "refunds.manage",
  "refunds.approve",
] as const;

export type PermissionCode = (typeof ALL_PERMISSIONS)[number];

export const DEFAULT_ROLE_PERMISSIONS: Record<BankingRole, string[]> = {
  super_admin: [...ALL_PERMISSIONS],
  bank_admin: ALL_PERMISSIONS.filter((p) => p !== "admin.backup"),
  branch_manager: [
    "customers.view",
    "customers.manage",
    "kyc.verify",
    "accounts.view",
    "accounts.manage",
    "deposits.process",
    "deposits.reverse",
    "withdrawals.process",
    "withdrawals.reverse",
    "transfers.execute",
    "transfers.reverse",
    "cards.manage",
    "branches.manage",
    "atm.manage",
    "reports.view",
    "audit.view",
    "refunds.submit",
    "refunds.manage",
    "refunds.approve",
  ],
  teller: [
    "customers.view",
    "accounts.view",
    "deposits.process",
    "withdrawals.process",
    "transfers.execute",
    "bills.pay",
    "fx.trade",
    "refunds.submit",
  ],
  loan_officer: [
    "customers.view",
    "accounts.view",
    "loans.apply",
    "loans.approve",
    "loans.disburse",
    "reports.view",
  ],
  accountant: [
    "accounts.view",
    "transactions.reconcile",
    "reports.view",
    "audit.view",
    "fx.manage_rates",
    "refunds.approve",
  ],
  auditor: [
    "customers.view",
    "accounts.view",
    "transactions.reconcile",
    "fraud.manage",
    "compliance.report",
    "reports.view",
    "audit.view",
    "refunds.manage",
  ],
  customer: [
    "accounts.view",
    "deposits.process",
    "withdrawals.process",
    "transfers.execute",
    "cards.manage",
    "loans.apply",
    "bills.pay",
    "savings.manage",
    "fx.trade",
    "refunds.submit",
  ],
};

export function hasPermission(
  role: BankingRole | undefined,
  permission: string,
  matrix: Record<BankingRole, string[]> = DEFAULT_ROLE_PERMISSIONS,
): boolean {
  if (!role) return false;
  if (role === "super_admin") return true;
  return (matrix[role] ?? []).includes(permission);
}

export function canAccessPortal(role: BankingRole | undefined, portal: PortalId): boolean {
  if (!role) return false;
  return ROLE_DEFINITIONS[role].portals.includes(portal);
}
