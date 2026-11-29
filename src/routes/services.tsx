import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { CheckCircle2, ArrowRight, ArrowLeftRight, Receipt, ShieldCheck } from "lucide-react";
import { PageHero, PageShell } from "@/components/page-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BANK_SERVICES } from "@/lib/site-data";
import { formatMoney, useBanking } from "@/lib/banking/store";
import heroOps from "@/assets/hero-operations.jpg";

export const Route = createFileRoute("/services")({
  component: ServicesPage,
  head: () => ({
    meta: [
      { title: "Banking Services & Accounts — Summit Bank" },
      {
        name: "description",
        content:
          "Compare Summit Bank checking, savings, fixed deposit, business, and foreign currency accounts, plus cards, loans, transfers, and bill payments.",
      },
    ],
  }),
});

const BILLER_CATEGORIES = [
  "Electricity Bills",
  "Water Utilities",
  "Internet & Fiber",
  "Television Subscriptions",
  "School & Tuition Fees",
  "Government Taxes",
  "Insurance Premiums",
  "Mobile Airtime & Data",
  "Merchant POS Payments",
];

function ServicesPage() {
  const { state, currentUser } = useBanking();
  const [fxAmount, setFxAmount] = useState("1000");
  const [fxPairId, setFxPairId] = useState(state.exchangeRates[0]?.id ?? "");

  const selectedFx = state.exchangeRates.find((r) => r.id === fxPairId) ?? state.exchangeRates[0];
  const amtNum = Math.max(0, Number(fxAmount) || 0);
  const converted = selectedFx ? amtNum * selectedFx.rate : 0;
  const fxFee = amtNum * (state.config.fees.fxSpreadPct / 100);

  return (
    <PageShell>
      <PageHero
        eyebrow="Products & Services"
        title="Accounts, lending, cards, and global payments built around your goals."
        intro="Transparent rates, clear limits, and instant online management across every personal and commercial banking product."
        image={heroOps}
        alt="Summit Bank Services"
      />

      {/* Account Types Comparison Cards */}
      <section className="py-16 bg-background">
        <div className="container-page space-y-10">
          <div>
            <p className="eyebrow">Deposit Accounts</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight">Compare Account Types</h2>
            <p className="mt-2 text-sm text-muted-foreground max-w-2xl">
              Every account includes online &amp; mobile access, downloadable CSV statements, real-time balance inquiry, and double-entry ledger protection.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {state.accountTypes.map((t) => (
              <Card key={t.code} className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{t.name}</CardTitle>
                    <Badge variant="secondary">{t.interestRateApy}% APY</Badge>
                  </div>
                  <CardDescription>
                    Min Balance: {formatMoney(t.minBalance)} · Monthly Fee: {formatMoney(t.monthlyFee)}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 text-sm">
                  <div className="space-y-1.5 text-xs text-muted-foreground">
                    <div className="flex justify-between">
                      <span>Daily Withdrawal Limit</span>
                      <span className="font-semibold text-foreground">{formatMoney(t.dailyWithdrawalLimit)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Daily Transfer Limit</span>
                      <span className="font-semibold text-foreground">{formatMoney(t.dailyTransferLimit)}</span>
                    </div>
                  </div>
                  {currentUser ? (
                    <Button asChild className="w-full" size="sm">
                      <Link to="/banking">
                        Open {t.name} <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  ) : (
                    <Button asChild className="w-full" size="sm">
                      <Link to="/auth" search={{ mode: "register" }}>
                        Open {t.name} <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Side-by-Side Comparison Table */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Full Account Specifications Matrix</CardTitle>
              <CardDescription>Live rates, minimum balances, and transaction limits across all 5 account classes</CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                    <th className="pb-2.5 pr-4">Account Type</th>
                    <th className="pb-2.5 pr-4">APY</th>
                    <th className="pb-2.5 pr-4">Min Balance</th>
                    <th className="pb-2.5 pr-4">Monthly Fee</th>
                    <th className="pb-2.5 pr-4">Daily Withdrawal</th>
                    <th className="pb-2.5">Daily Transfer</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {state.accountTypes.map((t) => (
                    <tr key={t.code}>
                      <td className="py-3 pr-4 font-semibold">{t.name}</td>
                      <td className="py-3 pr-4 font-mono text-primary font-semibold">{t.interestRateApy}%</td>
                      <td className="py-3 pr-4">{formatMoney(t.minBalance)}</td>
                      <td className="py-3 pr-4">{t.monthlyFee === 0 ? "Free" : formatMoney(t.monthlyFee)}</td>
                      <td className="py-3 pr-4">{formatMoney(t.dailyWithdrawalLimit)}</td>
                      <td className="py-3">{formatMoney(t.dailyTransferLimit)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Transparent Fees & Live FX Converter */}
      <section className="py-16 bg-surface border-y border-border">
        <div className="container-page grid gap-8 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-primary" /> Transparent Fee &amp; Rate Schedule
              </CardTitle>
              <CardDescription>No hidden charges—every transaction displays fees before confirmation</CardDescription>
            </CardHeader>
            <CardContent className="divide-y divide-border text-sm">
              <div className="flex justify-between py-2.5">
                <span className="text-muted-foreground">Internal Summit Transfer</span>
                <span className="font-semibold text-emerald-600">Free ($0.00)</span>
              </div>
              <div className="flex justify-between py-2.5">
                <span className="text-muted-foreground">Domestic Interbank Transfer (ACH)</span>
                <span className="font-semibold">{formatMoney(state.config.fees.interbankTransferFee)}</span>
              </div>
              <div className="flex justify-between py-2.5">
                <span className="text-muted-foreground">International SWIFT Wire</span>
                <span className="font-semibold">{formatMoney(state.config.fees.internationalWireFee)}</span>
              </div>
              <div className="flex justify-between py-2.5">
                <span className="text-muted-foreground">Mobile Money Wallet Transfer</span>
                <span className="font-semibold">{formatMoney(state.config.fees.mobileMoneyFee)}</span>
              </div>
              <div className="flex justify-between py-2.5">
                <span className="text-muted-foreground">Out-of-Network ATM Withdrawal</span>
                <span className="font-semibold">{formatMoney(state.config.fees.atmWithdrawalFee)}</span>
              </div>
              <div className="flex justify-between py-2.5">
                <span className="text-muted-foreground">Foreign Exchange Conversion Spread</span>
                <span className="font-semibold">{state.config.fees.fxSpreadPct}%</span>
              </div>
              <div className="flex justify-between py-2.5">
                <span className="text-muted-foreground">Personal / Business Loan APR</span>
                <span className="font-semibold">
                  {state.config.interestRates.personalLoanApr}% / {state.config.interestRates.businessLoanApr}%
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <ArrowLeftRight className="h-5 w-5 text-primary" /> Live FX Conversion Preview
              </CardTitle>
              <CardDescription>Calculate real-time foreign exchange conversions with our live desk rates</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Currency Pair</Label>
                  <select
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    value={fxPairId}
                    onChange={(e) => setFxPairId(e.target.value)}
                  >
                    {state.exchangeRates.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.base} → {r.quote} ({r.rate})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label>Amount ({selectedFx?.base ?? "USD"})</Label>
                  <Input type="number" min="1" value={fxAmount} onChange={(e) => setFxAmount(e.target.value)} />
                </div>
              </div>
              {selectedFx && (
                <div className="rounded-md border border-border bg-surface p-4 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Live Exchange Rate</span>
                    <span className="font-mono font-semibold">
                      1 {selectedFx.base} = {selectedFx.rate} {selectedFx.quote}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Estimated Converted Amount</span>
                    <span className="text-lg font-bold text-primary">{formatMoney(converted, selectedFx.quote)}</span>
                  </div>
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Conversion Fee ({state.config.fees.fxSpreadPct}%)</span>
                    <span>{formatMoney(fxFee, selectedFx.base)}</span>
                  </div>
                </div>
              )}
              <Button asChild className="w-full" variant="outline">
                <Link to={currentUser ? "/banking" : "/auth"}>
                  Convert Inside Online Banking <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Supported Bill Payments */}
      <section className="py-14 bg-background">
        <div className="container-page">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <p className="eyebrow">Bill Payment Network</p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight flex items-center gap-2">
                <Receipt className="h-5 w-5 text-primary" /> 9 Supported Bill &amp; Utility Categories
              </h2>
            </div>
            <Button asChild size="sm" variant="outline">
              <Link to={currentUser ? "/banking" : "/auth"}>Pay a Bill Online</Link>
            </Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-3">
            {BILLER_CATEGORIES.map((cat) => (
              <div key={cat} className="rounded-md border border-border bg-surface px-4 py-3 text-sm font-medium flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                <span>{cat}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Full Services Breakdown */}
      <section className="py-16 bg-surface border-t border-border">
        <div className="container-page space-y-6">
          <div>
            <p className="eyebrow">Full-Service Capabilities</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight">Digital &amp; Branch Banking Services</h2>
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            {BANK_SERVICES.map((svc) => (
              <Card key={svc.slug} id={svc.slug}>
                <CardHeader>
                  <CardTitle className="text-xl">{svc.title}</CardTitle>
                  <CardDescription>{svc.summary}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    {svc.highlights.map((h) => (
                      <li key={h} className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                  <Button asChild variant="outline" size="sm">
                    <Link to={currentUser ? "/banking" : "/auth"}>
                      Access in Online Banking <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>
    </PageShell>
  );
}
