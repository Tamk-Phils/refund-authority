import { useState } from "react";
import { Landmark, Snowflake, PlayCircle, XCircle, Plus, Users } from "lucide-react";
import { formatMoney, useBanking } from "@/lib/banking/store";
import { createBankAccount, updateAccountStatus } from "@/lib/banking/engine";
import type { AccountTypeCode } from "@/lib/banking/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

export function AccountsPanel() {
  const { state, currentUser, currentCustomer, run, updateState } = useBanking();
  const isStaff = currentUser?.role !== "customer";

  const [customerId, setCustomerId] = useState(currentCustomer?.id ?? state.customers[0]?.id ?? "");
  const [jointHolderId, setJointHolderId] = useState("");
  const [accountType, setAccountType] = useState<AccountTypeCode>("savings");
  const [currency, setCurrency] = useState("USD");
  const [branchId, setBranchId] = useState(state.branches[0]?.id ?? "br-hq");
  const [openingDeposit, setOpeningDeposit] = useState("0");

  const visibleAccounts = isStaff
    ? state.accounts
    : state.accounts.filter(
        (a) => a.customerId === currentCustomer?.id || a.jointHolderCustomerId === currentCustomer?.id,
      );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    run((s) =>
      createBankAccount(s, {
        customerId: isStaff ? customerId : currentCustomer!.id,
        accountType,
        currency,
        branchId,
        jointHolderCustomerId: jointHolderId || undefined,
        openingDeposit: Number(openingDeposit) || 0,
      }),
    );
    setOpeningDeposit("0");
    setJointHolderId("");
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Bank Account Management</h2>
        <p className="text-sm text-muted-foreground">
          Create individual, joint, business, fixed-deposit, and foreign-currency accounts with automated account numbering and minimum balance controls.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Plus className="h-4 w-4 text-primary" /> Open New Bank Account
            </CardTitle>
            <CardDescription>Auto-generates unique branch-prefixed account number</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-3">
              {isStaff && (
                <div>
                  <Label>Primary Customer</Label>
                  <select
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    value={customerId}
                    onChange={(e) => setCustomerId(e.target.value)}
                  >
                    {state.customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.fullName} ({c.customerNumber})
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <Label>Joint Account Co-Holder (Optional)</Label>
                <select
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={jointHolderId}
                  onChange={(e) => setJointHolderId(e.target.value)}
                >
                  <option value="">None (Single Owner)</option>
                  {state.customers
                    .filter((c) => c.id !== (isStaff ? customerId : currentCustomer?.id))
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.fullName} ({c.customerNumber})
                      </option>
                    ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label>Account Type</Label>
                  <select
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    value={accountType}
                    onChange={(e) => setAccountType(e.target.value as AccountTypeCode)}
                  >
                    {state.accountTypes.map((t) => (
                      <option key={t.code} value={t.code}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label>Currency</Label>
                  <select
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                  >
                    {state.config.supportedCurrencies.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <Label>Home Branch</Label>
                <select
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={branchId}
                  onChange={(e) => setBranchId(e.target.value)}
                >
                  {state.branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.branchCode} — {b.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label>Opening Deposit (Optional)</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={openingDeposit}
                  onChange={(e) => setOpeningDeposit(e.target.value)}
                />
              </div>
              <Button type="submit" className="w-full">
                Create Account
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Landmark className="h-4 w-4 text-primary" /> Accounts Registry ({visibleAccounts.length})
            </CardTitle>
            <CardDescription>Balances, minimum balance rules, limits, and lifecycle controls</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {visibleAccounts.map((acct) => {
              const owner = state.customers.find((c) => c.id === acct.customerId);
              const branch = state.branches.find((b) => b.id === acct.branchId);
              return (
                <div key={acct.id} className="rounded-md border border-border p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-base">{acct.accountNumber}</span>
                        <Badge variant={acct.status === "active" ? "default" : acct.status === "frozen" ? "destructive" : "secondary"}>
                          {acct.status}
                        </Badge>
                        <Badge variant="outline" className="uppercase">
                          {acct.accountType.replace("_", " ")}
                        </Badge>
                        {acct.jointHolderName && (
                          <Badge variant="secondary" className="gap-1">
                            <Users className="h-3 w-3" /> Joint: {acct.jointHolderName}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Owner: <span className="text-foreground font-medium">{owner?.fullName}</span> · Branch:{" "}
                        {branch?.name} · Min Balance: {formatMoney(acct.minimumBalance, acct.currency)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold">{formatMoney(acct.availableBalance, acct.currency)}</p>
                      <p className="text-xs text-muted-foreground">
                        Current: {formatMoney(acct.currentBalance, acct.currency)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5 text-xs">
                    <span className="text-muted-foreground">
                      Daily Withdrawal Limit: {formatMoney(acct.dailyWithdrawalLimit, acct.currency)} · Daily Transfer:{" "}
                      {formatMoney(acct.dailyTransferLimit, acct.currency)}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {acct.status !== "active" && acct.status !== "closed" && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs"
                          onClick={() => run((s) => updateAccountStatus(s, acct.id, "active"))}
                        >
                          <PlayCircle className="mr-1 h-3 w-3" /> Activate
                        </Button>
                      )}
                      {acct.status === "active" && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs"
                          onClick={() => run((s) => updateAccountStatus(s, acct.id, "frozen"))}
                        >
                          <Snowflake className="mr-1 h-3 w-3" /> Freeze
                        </Button>
                      )}
                      {isStaff && acct.status !== "closed" && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs"
                          onClick={() =>
                            updateState(
                              (s) => ({
                                ...s,
                                accounts: s.accounts.map((a) =>
                                  a.id === acct.id ? { ...a, minimumBalance: a.minimumBalance === 0 ? 500 : 0 } : a,
                                ),
                              }),
                              `Toggled minimum balance rule for ${acct.accountNumber}`,
                            )
                          }
                        >
                          Toggle Min Bal
                        </Button>
                      )}
                      {acct.status !== "closed" && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 text-xs text-destructive"
                          onClick={() => run((s) => updateAccountStatus(s, acct.id, "closed"))}
                        >
                          <XCircle className="mr-1 h-3 w-3" /> Close
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
