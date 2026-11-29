import { useState } from "react";
import { ArrowDownToLine, ArrowUpFromLine, RotateCcw, Receipt } from "lucide-react";
import { formatMoney, useBanking } from "@/lib/banking/store";
import { processDeposit, processWithdrawal, reverseTransaction } from "@/lib/banking/engine";
import type { DepositMethod, WithdrawalMethod } from "@/lib/banking/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function DepositsWithdrawalsPanel() {
  const { state, currentUser, currentCustomer, run, can } = useBanking();
  const isStaff = currentUser?.role !== "customer";
  const accounts = isStaff
    ? state.accounts.filter((a) => a.status === "active")
    : state.accounts.filter((a) => a.customerId === currentCustomer?.id && a.status === "active");
  const myAccountIds = new Set(accounts.map((a) => a.id));
  const visibleDeposits = isStaff ? state.deposits : state.deposits.filter((d) => myAccountIds.has(d.accountId));
  const visibleWithdrawals = isStaff ? state.withdrawals : state.withdrawals.filter((w) => myAccountIds.has(w.accountId));

  const [depAcct, setDepAcct] = useState(accounts[0]?.id ?? "");
  const [depMethod, setDepMethod] = useState<DepositMethod>("cash");
  const [depAmount, setDepAmount] = useState("1500");
  const [depositor, setDepositor] = useState(currentUser?.fullName ?? "Walk-in Depositor");
  const [chequeNum, setChequeNum] = useState("");

  const [wdAcct, setWdAcct] = useState(accounts[0]?.id ?? "");
  const [wdMethod, setWdMethod] = useState<WithdrawalMethod>("cash");
  const [wdAmount, setWdAmount] = useState("400");
  const [wdAtm, setWdAtm] = useState(state.atms[0]?.id ?? "");

  const [receiptText, setReceiptText] = useState<string | null>(null);

  const handleDeposit = (e: React.FormEvent) => {
    e.preventDefault();
    const acctId = depAcct || accounts[0]?.id;
    if (!acctId) return;
    const res = run((s) =>
      processDeposit(s, {
        accountId: acctId,
        amount: Number(depAmount),
        method: depMethod,
        depositorName: depositor,
        chequeNumber: depMethod === "cheque" ? chequeNum : undefined,
      }),
    );
    if (res.ok && res.data) {
      setReceiptText(
        `DEPOSIT RECEIPT | Ref: ${res.data.reference} | Method: ${depMethod.toUpperCase()} | Amount: ${formatMoney(res.data.amount, res.data.currency)} | Date: ${res.data.createdAt}`,
      );
    }
  };

  const handleWithdrawal = (e: React.FormEvent) => {
    e.preventDefault();
    const acctId = wdAcct || accounts[0]?.id;
    if (!acctId) return;
    const res = run((s) =>
      processWithdrawal(s, {
        accountId: acctId,
        amount: Number(wdAmount),
        method: wdMethod,
        atmId: wdMethod === "atm" ? wdAtm : undefined,
      }),
    );
    if (res.ok && res.data) {
      setReceiptText(
        `WITHDRAWAL RECEIPT | Ref: ${res.data.reference} | Method: ${wdMethod.toUpperCase()} | Amount: ${formatMoney(res.data.amount, res.data.currency)} | Fee: ${formatMoney(res.data.fee, res.data.currency)} | Date: ${res.data.createdAt}`,
      );
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Deposit & Withdrawal Management</h2>
        <p className="text-sm text-muted-foreground">
          Process cash, mobile money, bank transfer, cheque deposits and verified cash/ATM/mobile withdrawals with limit enforcement, receipts, and reversals.
        </p>
      </div>

      {receiptText && (
        <div className="rounded-md border border-primary/40 bg-accent/40 p-3 flex items-center justify-between gap-4 text-xs font-mono">
          <div className="flex items-center gap-2">
            <Receipt className="h-4 w-4 text-primary shrink-0" />
            <span>{receiptText}</span>
          </div>
          <Button size="sm" variant="outline" onClick={() => window.print()}>
            Print Receipt
          </Button>
        </div>
      )}

      <Tabs defaultValue="deposits">
        <TabsList>
          <TabsTrigger value="deposits">
            <ArrowDownToLine className="mr-2 h-4 w-4" /> Deposits ({visibleDeposits.length})
          </TabsTrigger>
          <TabsTrigger value="withdrawals">
            <ArrowUpFromLine className="mr-2 h-4 w-4" /> Withdrawals ({visibleWithdrawals.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="deposits" className="grid gap-6 lg:grid-cols-3 mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Record Deposit</CardTitle>
              <CardDescription>Double-entry credit to customer deposit liability</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleDeposit} className="space-y-3">
                <div>
                  <Label>Destination Account</Label>
                  <select
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    value={depAcct}
                    onChange={(e) => setDepAcct(e.target.value)}
                  >
                    {accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.accountNumber} ({a.currency} {a.availableBalance.toLocaleString()})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label>Deposit Method</Label>
                  <select
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    value={depMethod}
                    onChange={(e) => setDepMethod(e.target.value as DepositMethod)}
                  >
                    <option value="cash">Cash Deposit (Branch)</option>
                    <option value="mobile_money">Mobile Money Deposit</option>
                    <option value="bank_transfer">Bank Transfer Deposit</option>
                    <option value="cheque">Cheque Deposit</option>
                  </select>
                </div>
                {depMethod === "cheque" && (
                  <div>
                    <Label>Cheque Number</Label>
                    <Input value={chequeNum} onChange={(e) => setChequeNum(e.target.value)} placeholder="CHQ-009214" required />
                  </div>
                )}
                <div>
                  <Label>Amount</Label>
                  <Input type="number" min="1" step="0.01" value={depAmount} onChange={(e) => setDepAmount(e.target.value)} required />
                </div>
                <div>
                  <Label>Depositor Name</Label>
                  <Input value={depositor} onChange={(e) => setDepositor(e.target.value)} required />
                </div>
                <Button type="submit" className="w-full">Confirm Deposit</Button>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">Deposit History</CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-border">
              {visibleDeposits.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">No deposits recorded yet.</p>
              ) : (
                visibleDeposits.map((d) => {
                const acct = state.accounts.find((a) => a.id === d.accountId);
                return (
                  <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                    <div>
                      <p className="font-semibold">
                        {d.reference} · <span className="uppercase text-xs text-muted-foreground">{d.method.replace("_", " ")}</span>
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Acct {acct?.accountNumber} · By {d.depositorName} · {d.createdAt.slice(0, 16).replace("T", " ")}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <p className="font-bold text-emerald-600">+{formatMoney(d.amount, d.currency)}</p>
                        <Badge variant={d.status === "successful" ? "default" : "secondary"}>{d.status}</Badge>
                      </div>
                      {d.status === "successful" && can("deposits.reverse") && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => run((s) => reverseTransaction(s, d.transactionId, "Deposit reversal"))}
                        >
                          <RotateCcw className="mr-1 h-3 w-3" /> Reverse
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="withdrawals" className="grid gap-6 lg:grid-cols-3 mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Process Withdrawal</CardTitle>
              <CardDescription>Enforces balance, min balance, and daily withdrawal limits</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleWithdrawal} className="space-y-3">
                <div>
                  <Label>Source Account</Label>
                  <select
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    value={wdAcct}
                    onChange={(e) => setWdAcct(e.target.value)}
                  >
                    {accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.accountNumber} ({a.currency} {a.availableBalance.toLocaleString()})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label>Withdrawal Channel</Label>
                  <select
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    value={wdMethod}
                    onChange={(e) => setWdMethod(e.target.value as WithdrawalMethod)}
                  >
                    <option value="cash">Branch Cash Withdrawal</option>
                    <option value="atm">ATM Withdrawal (Fee ${state.config.fees.atmWithdrawalFee})</option>
                    <option value="mobile">Mobile Banking Withdrawal</option>
                  </select>
                </div>
                {wdMethod === "atm" && (
                  <div>
                    <Label>ATM Terminal</Label>
                    <select
                      className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                      value={wdAtm}
                      onChange={(e) => setWdAtm(e.target.value)}
                    >
                      {state.atms.map((atm) => (
                        <option key={atm.id} value={atm.id}>
                          {atm.terminalId} — {atm.location} (${atm.cashAvailable.toLocaleString()})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <Label>Amount</Label>
                  <Input type="number" min="1" step="0.01" value={wdAmount} onChange={(e) => setWdAmount(e.target.value)} required />
                </div>
                <Button type="submit" className="w-full">Verify & Withdraw</Button>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">Withdrawal History</CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-border">
              {visibleWithdrawals.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">No withdrawals recorded yet.</p>
              ) : (
                visibleWithdrawals.map((w) => {
                  const acct = state.accounts.find((a) => a.id === w.accountId);
                  return (
                    <div key={w.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                      <div>
                        <p className="font-semibold">
                          {w.reference} · <span className="uppercase text-xs text-muted-foreground">{w.method}</span>
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Acct {acct?.accountNumber} · Verified by {w.verifiedBy} · {w.createdAt.slice(0, 16).replace("T", " ")}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className="font-bold">-{formatMoney(w.amount, w.currency)}</p>
                          <Badge variant={w.status === "successful" ? "default" : "secondary"}>{w.status}</Badge>
                        </div>
                        {w.status === "successful" && can("withdrawals.reverse") && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => run((s) => reverseTransaction(s, w.transactionId, "Withdrawal reversal"))}
                          >
                            <RotateCcw className="mr-1 h-3 w-3" /> Reverse
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
