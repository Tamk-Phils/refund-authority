import { useMemo, useState } from "react";
import { Search, Scale, CheckCircle2, AlertTriangle, Download, RotateCcw } from "lucide-react";
import { downloadCsv, formatMoney, useBanking } from "@/lib/banking/store";
import { reconcileLedger, reverseTransaction } from "@/lib/banking/engine";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function TransactionsPanel() {
  const { state, currentUser, currentCustomer, run, can } = useBanking();
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const isStaff = currentUser?.role !== "customer";
  const myAccountIds = useMemo(
    () =>
      new Set(
        state.accounts
          .filter((a) => a.customerId === currentCustomer?.id || a.jointHolderCustomerId === currentCustomer?.id)
          .map((a) => a.id),
      ),
    [state.accounts, currentCustomer?.id],
  );

  const filtered = useMemo(() => {
    return state.transactions.filter((t) => {
      if (!isStaff) {
        const belongs =
          (t.sourceAccountId && myAccountIds.has(t.sourceAccountId)) ||
          (t.destinationAccountId && myAccountIds.has(t.destinationAccountId));
        if (!belongs) return false;
      }
      if (typeFilter !== "all" && t.type !== typeFilter) return false;
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          t.reference.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          String(t.amount).includes(q)
        );
      }
      return true;
    });
  }, [state.transactions, isStaff, myAccountIds, query, typeFilter, statusFilter]);

  const recon = useMemo(() => reconcileLedger(state), [state]);

  const handleExport = () => {
    downloadCsv(
      "transactions-ledger.csv",
      ["Date", "Reference", "Type", "Status", "Amount", "Fee", "Currency", "Channel", "Description"],
      filtered.map((t) => [
        t.createdAt,
        t.reference,
        t.type,
        t.status,
        t.amount,
        t.fee,
        t.currency,
        t.channel,
        t.description,
      ]),
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Transaction & Double-Entry Ledger</h2>
          <p className="text-sm text-muted-foreground">
            Search, filter, audit immutable debit/credit ledger entries, run real-time reconciliation, and export receipts.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={handleExport}>
          <Download className="mr-2 h-4 w-4" /> Export CSV
        </Button>
      </div>

      <Tabs defaultValue="history">
        <TabsList>
          <TabsTrigger value="history">Transaction History ({filtered.length})</TabsTrigger>
          <TabsTrigger value="ledger">Double-Entry Ledger ({state.ledgerEntries.length})</TabsTrigger>
          <TabsTrigger value="reconciliation">
            <Scale className="mr-1.5 h-3.5 w-3.5" /> Reconciliation
          </TabsTrigger>
        </TabsList>

        <TabsContent value="history" className="space-y-4 mt-4">
          <Card>
            <CardContent className="pt-4 flex flex-wrap gap-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  className="pl-8"
                  placeholder="Search reference, description, or amount..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <select
                className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <option value="all">All Types</option>
                <option value="deposit">Deposit</option>
                <option value="withdrawal">Withdrawal</option>
                <option value="transfer">Transfer</option>
                <option value="bill_payment">Bill Payment</option>
                <option value="loan_disbursement">Loan Disbursement</option>
                <option value="loan_repayment">Loan Repayment</option>
                <option value="card_purchase">Card Purchase</option>
                <option value="fx_conversion">FX Conversion</option>
                <option value="interest_credit">Interest Credit</option>
                <option value="reversal">Reversal</option>
              </select>
              <select
                className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All Statuses</option>
                <option value="successful">Successful</option>
                <option value="pending">Pending</option>
                <option value="reversed">Reversed</option>
                <option value="failed">Failed</option>
              </select>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-4 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                    <th className="pb-2 pr-3">Reference</th>
                    <th className="pb-2 pr-3">Type</th>
                    <th className="pb-2 pr-3">Description</th>
                    <th className="pb-2 pr-3 text-right">Amount</th>
                    <th className="pb-2 pr-3">Status</th>
                    <th className="pb-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((tx) => (
                    <tr key={tx.id}>
                      <td className="py-2.5 pr-3 font-mono text-xs">{tx.reference}</td>
                      <td className="py-2.5 pr-3">
                        <Badge variant="outline" className="text-[10px] uppercase">{tx.type.replace("_", " ")}</Badge>
                      </td>
                      <td className="py-2.5 pr-3">
                        <p className="font-medium">{tx.description}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {tx.createdAt.slice(0, 16).replace("T", " ")} · Channel: {tx.channel}
                        </p>
                      </td>
                      <td className="py-2.5 pr-3 text-right font-semibold">
                        {formatMoney(tx.amount, tx.currency)}
                        {tx.fee > 0 && (
                          <span className="block text-[10px] text-muted-foreground">
                            +{formatMoney(tx.fee, tx.currency)} fee
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 pr-3">
                        <Badge variant={tx.status === "successful" ? "default" : "secondary"}>{tx.status}</Badge>
                      </td>
                      <td className="py-2.5 text-right">
                        {tx.status === "successful" && tx.type !== "reversal" && can("transfers.reverse") && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 text-xs"
                            onClick={() => run((s) => reverseTransaction(s, tx.id, "Manual ledger reversal"))}
                          >
                            <RotateCcw className="mr-1 h-3 w-3" /> Reverse
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ledger" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Immutable Double-Entry Financial Ledger</CardTitle>
              <CardDescription>Every transaction posts balanced Debit and Credit entries across GL and customer accounts</CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border text-left uppercase text-muted-foreground">
                    <th className="pb-2 pr-3">Timestamp</th>
                    <th className="pb-2 pr-3">Tx Ref</th>
                    <th className="pb-2 pr-3">GL Account</th>
                    <th className="pb-2 pr-3">Direction</th>
                    <th className="pb-2 pr-3 text-right">Debit</th>
                    <th className="pb-2 text-right">Credit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border font-mono">
                  {state.ledgerEntries.slice(0, 60).map((e) => (
                    <tr key={e.id}>
                      <td className="py-2 pr-3 text-muted-foreground">{e.createdAt.slice(0, 16).replace("T", " ")}</td>
                      <td className="py-2 pr-3">{e.transactionRef}</td>
                      <td className="py-2 pr-3">{e.glAccountCode}</td>
                      <td className="py-2 pr-3">
                        <Badge variant={e.direction === "debit" ? "outline" : "secondary"} className="text-[10px]">
                          {e.direction.toUpperCase()}
                        </Badge>
                      </td>
                      <td className="py-2 pr-3 text-right">
                        {e.direction === "debit" ? formatMoney(e.amount, e.currency) : "—"}
                      </td>
                      <td className="py-2 text-right">
                        {e.direction === "credit" ? formatMoney(e.amount, e.currency) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="reconciliation" className="space-y-4 mt-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base">Real-Time Double-Entry Reconciliation</CardTitle>
                  <CardDescription>Compares GL Debits vs Credits and Account Balances vs Ledger Sums</CardDescription>
                </div>
                <Badge variant={recon.allBalanced ? "default" : "destructive"} className="gap-1.5 py-1 px-3">
                  {recon.allBalanced ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
                  {recon.allBalanced ? "100% BALANCED" : "DISCREPANCY DETECTED"}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                {Object.entries(recon.byCurrency).map(([cur, vals]) => (
                  <div key={cur} className="rounded-md border border-border p-3 text-sm">
                    <div className="flex justify-between font-semibold">
                      <span>{cur} Trial Balance</span>
                      <Badge variant={vals.balanced ? "default" : "destructive"}>
                        {vals.balanced ? "Balanced" : "Mismatch"}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Debits: {formatMoney(vals.debits, cur)} · Credits: {formatMoney(vals.credits, cur)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="divide-y divide-border text-sm">
                {recon.accountDiscrepancies.map((d) => (
                  <div key={d.accountNumber} className="flex items-center justify-between py-2">
                    <span className="font-mono">{d.accountNumber} ({d.currency})</span>
                    <div className="flex items-center gap-4 text-xs">
                      <span>Account: {formatMoney(d.accountBalance, d.currency)}</span>
                      <span>Ledger: {formatMoney(d.ledgerBalance, d.currency)}</span>
                      <Badge variant={d.matched ? "default" : "destructive"}>
                        {d.matched ? "Match" : `Diff ${d.diff}`}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
