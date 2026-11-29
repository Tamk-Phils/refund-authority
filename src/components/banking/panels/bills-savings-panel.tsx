import { useState } from "react";
import { Receipt, PiggyBank, TrendingUp, AlertCircle } from "lucide-react";
import { formatMoney, useBanking } from "@/lib/banking/store";
import {
  createSavingsProduct,
  creditSavingsInterest,
  earlyWithdrawSavings,
  payBill,
} from "@/lib/banking/engine";
import type { BillCategory, SavingsInvestment } from "@/lib/banking/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const BILL_CATEGORIES: { code: BillCategory; label: string; sampleBiller: string }[] = [
  { code: "electricity", label: "Electricity Bills", sampleBiller: "Delmarva Power Electric" },
  { code: "water", label: "Water Bills", sampleBiller: "City Water Utility" },
  { code: "internet", label: "Internet Subscriptions", sampleBiller: "Verizon Fios Gigabit" },
  { code: "television", label: "Television Subscriptions", sampleBiller: "Comcast Xfinity TV" },
  { code: "school_fees", label: "School Fees", sampleBiller: "University of Delaware Bursar" },
  { code: "government_tax", label: "Government Taxes", sampleBiller: "IRS / State Revenue" },
  { code: "insurance", label: "Insurance Premiums", sampleBiller: "Allianz Commercial Insurance" },
  { code: "airtime", label: "Mobile Airtime & Data", sampleBiller: "AT&T / T-Mobile Prepaid" },
  { code: "merchant", label: "Merchant Payments", sampleBiller: "Retail Merchant POS" },
];

export function BillsSavingsPanel() {
  const { state, currentUser, currentCustomer, run } = useBanking();
  const isStaff = currentUser?.role !== "customer";
  const accounts = isStaff
    ? state.accounts.filter((a) => a.status === "active")
    : state.accounts.filter((a) => a.customerId === currentCustomer?.id && a.status === "active");
  const myAccountIds = new Set(accounts.map((a) => a.id));
  const visibleBills = isStaff ? state.billPayments : state.billPayments.filter((b) => myAccountIds.has(b.accountId));
  const visibleSavings = isStaff
    ? state.savingsProducts
    : state.savingsProducts.filter((p) => p.customerId === currentCustomer?.id);

  // Bill payment state
  const [billAcct, setBillAcct] = useState(accounts[0]?.id ?? "");
  const [billCat, setBillCat] = useState<BillCategory>("electricity");
  const [billerName, setBillerName] = useState("Delmarva Power Electric");
  const [billRef, setBillRef] = useState("MTR-882011");
  const [billAmt, setBillAmt] = useState("120");
  const [billRecurring, setBillRecurring] = useState(false);

  // Savings state
  const [savAcct, setSavAcct] = useState(accounts[0]?.id ?? "");
  const [savKind, setSavKind] = useState<SavingsInvestment["kind"]>("fixed_deposit");
  const [savName, setSavName] = useState("6-Month High Yield Fixed Deposit");
  const [savPrincipal, setSavPrincipal] = useState("5000");
  const [savTerm, setSavTerm] = useState("6");
  const [savAuto, setSavAuto] = useState("250");

  const handlePayBill = (e: React.FormEvent) => {
    e.preventDefault();
    const acctId = billAcct || accounts[0]?.id;
    if (!acctId) return;
    run((s) =>
      payBill(s, {
        accountId: acctId,
        category: billCat,
        billerName,
        customerReference: billRef,
        amount: Number(billAmt),
        isRecurring: billRecurring,
        recurrenceInterval: billRecurring ? "monthly" : undefined,
      }),
    );
  };

  const handleCreateSavings = (e: React.FormEvent) => {
    e.preventDefault();
    const acct = state.accounts.find((a) => a.id === (savAcct || accounts[0]?.id));
    if (!acct) return;
    run((s) =>
      createSavingsProduct(s, {
        customerId: acct.customerId,
        fundingAccountId: acct.id,
        kind: savKind,
        name: savName,
        principal: Number(savPrincipal),
        termMonths: savKind === "savings_plan" ? undefined : Number(savTerm),
        autoSaveAmount: savKind === "savings_plan" ? Number(savAuto) : 0,
      }),
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Bill Payments, Savings & Investments</h2>
        <p className="text-sm text-muted-foreground">
          Pay utilities, airtime, taxes, school fees, and merchants; manage structured savings plans, fixed deposits, investment accounts, interest payouts, and early withdrawals.
        </p>
      </div>

      <Tabs defaultValue="bills">
        <TabsList>
          <TabsTrigger value="bills">
            <Receipt className="mr-2 h-4 w-4" /> Bill Payments ({visibleBills.length})
          </TabsTrigger>
          <TabsTrigger value="savings">
            <PiggyBank className="mr-2 h-4 w-4" /> Savings & Investments ({visibleSavings.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="bills" className="grid gap-6 lg:grid-cols-3 mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Pay Utility / Service Bill</CardTitle>
              <CardDescription>Supports all 9 biller categories & scheduled recurring payments</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handlePayBill} className="space-y-3">
                <div>
                  <Label>Debit Account</Label>
                  <select
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    value={billAcct}
                    onChange={(e) => setBillAcct(e.target.value)}
                  >
                    {accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.accountNumber} ({a.currency} {a.availableBalance.toLocaleString()})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label>Category</Label>
                  <select
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    value={billCat}
                    onChange={(e) => {
                      const cat = e.target.value as BillCategory;
                      setBillCat(cat);
                      const found = BILL_CATEGORIES.find((b) => b.code === cat);
                      if (found) setBillerName(found.sampleBiller);
                    }}
                  >
                    {BILL_CATEGORIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label>Service Provider / Biller</Label>
                  <Input value={billerName} onChange={(e) => setBillerName(e.target.value)} required />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label>Meter / Account / Phone #</Label>
                    <Input value={billRef} onChange={(e) => setBillRef(e.target.value)} required />
                  </div>
                  <div>
                    <Label>Amount</Label>
                    <Input type="number" min="1" step="0.01" value={billAmt} onChange={(e) => setBillAmt(e.target.value)} required />
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs text-muted-foreground">
                  <input type="checkbox" checked={billRecurring} onChange={(e) => setBillRecurring(e.target.checked)} />
                  Schedule as monthly recurring bill payment
                </label>
                <Button type="submit" className="w-full">Verify & Pay Bill</Button>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">Bill Payment History & Receipts</CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-border">
              {visibleBills.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">No bill payments yet.</p>
              ) : visibleBills.map((b) => (
                <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{b.billerName}</span>
                      <Badge variant="outline" className="text-[10px] uppercase">{b.category.replace("_", " ")}</Badge>
                      {b.isRecurring && <Badge variant="secondary" className="text-[10px]">Recurring</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Ref: {b.reference} · Customer Ref: {b.customerReference} · {b.createdAt.slice(0, 10)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">{formatMoney(b.amount, b.currency)}</p>
                    <Badge>{b.status}</Badge>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="savings" className="grid gap-6 lg:grid-cols-3 mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Open Savings / Fixed Deposit / Investment</CardTitle>
              <CardDescription>
                Rates: Savings {state.config.interestRates.savingsApy}% · FD {state.config.interestRates.fixedDepositApy}% · Invest {state.config.interestRates.investmentApy}% APY
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateSavings} className="space-y-3">
                <div>
                  <Label>Funding Account</Label>
                  <select
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    value={savAcct}
                    onChange={(e) => setSavAcct(e.target.value)}
                  >
                    {accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.accountNumber} ({a.currency} {a.availableBalance.toLocaleString()})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label>Product Type</Label>
                  <select
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    value={savKind}
                    onChange={(e) => setSavKind(e.target.value as SavingsInvestment["kind"])}
                  >
                    <option value="savings_plan">Structured Savings Plan (Auto-Save)</option>
                    <option value="fixed_deposit">Fixed Deposit (Term Maturity)</option>
                    <option value="investment">Investment Account (Money Market)</option>
                  </select>
                </div>
                <div>
                  <Label>Plan Name</Label>
                  <Input value={savName} onChange={(e) => setSavName(e.target.value)} required />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label>Initial Principal ($)</Label>
                    <Input type="number" min="100" value={savPrincipal} onChange={(e) => setSavPrincipal(e.target.value)} required />
                  </div>
                  {savKind === "savings_plan" ? (
                    <div>
                      <Label>Auto-Save / Mo ($)</Label>
                      <Input type="number" min="0" value={savAuto} onChange={(e) => setSavAuto(e.target.value)} />
                    </div>
                  ) : (
                    <div>
                      <Label>Term (Months)</Label>
                      <Input type="number" min="1" max="60" value={savTerm} onChange={(e) => setSavTerm(e.target.value)} />
                    </div>
                  )}
                </div>
                <Button type="submit" className="w-full">Fund Product</Button>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">Active Savings & Investment Portfolio</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {visibleSavings.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">No savings or investment plans yet.</p>
              ) : visibleSavings.map((p) => (
                <div key={p.id} className="rounded-md border border-border p-3.5 space-y-2 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-semibold">{p.name}</span>
                      <Badge variant="outline" className="ml-2 text-[10px] uppercase">{p.kind.replace("_", " ")}</Badge>
                    </div>
                    <Badge variant={p.status === "active" ? "default" : "secondary"}>{p.status}</Badge>
                  </div>
                  <div className="flex flex-wrap justify-between text-xs text-muted-foreground">
                    <span>
                      Principal: <strong className="text-foreground">{formatMoney(p.principal)}</strong> · APY: {p.apy}% · Interest Accrued:{" "}
                      <strong className="text-emerald-600">{formatMoney(p.accruedInterest)}</strong>
                    </span>
                    <span>
                      {p.maturityDate ? `Matures: ${p.maturityDate}` : `Auto-Save: ${formatMoney(p.autoSaveAmount)}/mo`}
                    </span>
                  </div>
                  {p.status === "active" && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => run((s) => creditSavingsInterest(s, p.id))}>
                        <TrendingUp className="mr-1 h-3 w-3" /> Credit Monthly Interest
                      </Button>
                      <Button size="sm" variant="ghost" className="h-7 text-xs text-destructive" onClick={() => run((s) => earlyWithdrawSavings(s, p.id))}>
                        <AlertCircle className="mr-1 h-3 w-3" /> Early Withdraw ({p.earlyWithdrawalPenaltyPct}% penalty)
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
