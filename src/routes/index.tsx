import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowRight,
  Landmark,
  CreditCard,
  Send,
  HandCoins,
  PiggyBank,
  ShieldCheck,
  ArrowLeftRight,
  Lock,
  CheckCircle2,
  Building2,
  Calculator,
  BookOpen,
  Mail,
  User,
  BarChart3,
  PieChart,
  Check,
  Menu,
  X,
} from "lucide-react";
import { PageShell } from "@/components/page-shell";
import { BankHeroIllustration } from "@/components/bank-hero-illustration";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  BANK_SERVICES,
  BANKING_FAQS,
  BANKING_GUIDES,
  CUSTOMER_SEGMENTS,
  NAV,
  ONBOARDING_STEPS,
} from "@/lib/site-data";
import { formatMoney, useBanking } from "@/lib/banking/store";

export const Route = createFileRoute("/")({
  component: BankingHomePage,
  head: () => ({
    meta: [
      { title: "Summit Bank — Personal, Business & Digital Banking" },
      {
        name: "description",
        content:
          "Open checking, savings, business, and multi-currency accounts online. Instant transfers, cards, loans, bill payments, and 24/7 digital banking.",
      },
    ],
  }),
});

const SERVICE_ICONS: Record<string, typeof Landmark> = {
  accounts: Landmark,
  transfers: Send,
  cards: CreditCard,
  loans: HandCoins,
  savings: PiggyBank,
  "fx-bills": ArrowLeftRight,
};

function BankingHomePage() {
  const { state, currentUser } = useBanking();
  const [heroSlide, setHeroSlide] = useState(0);
  const [mobileMenu, setMobileMenu] = useState(false);

  // Interactive Loan & Savings Calculator state
  const [loanAmt, setLoanAmt] = useState("25000");
  const [loanMonths, setLoanMonths] = useState("36");
  const [savingsDeposit, setSavingsDeposit] = useState("15000");
  const [savingsMonths, setSavingsMonths] = useState("12");

  const apr = state.config.interestRates.personalLoanApr;
  const r = apr / 100 / 12;
  const p = Math.max(500, Number(loanAmt) || 0);
  const n = Math.max(3, Number(loanMonths) || 12);
  const monthlyPayment =
    r === 0 ? p / n : (p * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  const totalRepayment = monthlyPayment * n;
  const totalInterest = Math.max(0, totalRepayment - p);

  const fdApy = state.config.interestRates.fixedDepositApy;
  const dep = Math.max(100, Number(savingsDeposit) || 0);
  const depMonths = Math.max(1, Number(savingsMonths) || 12);
  const earnedYield = dep * (fdApy / 100) * (depMonths / 12);

  const heroSlides = [
    {
      title: "summit bank",
      subtitle: "Welcome to our site",
      body: "Manage personal and business accounts, instant transfers, virtual cards, fixed deposits, and loans on one real-time double-entry banking platform.",
      ctaLabel: "READ MORE",
      ctaTo: "/about" as const,
    },
    {
      title: "high-yield growth",
      subtitle: `Earn up to ${fdApy}% APY`,
      body: "Open a flexible savings plan or fixed deposit in minutes. Track monthly interest payouts and maturity dates directly from your digital dashboard.",
      ctaLabel: "VIEW RATES",
      ctaTo: "/services" as const,
    },
    {
      title: "secure & global",
      subtitle: `${state.config.supportedCurrencies.length} supported currencies`,
      body: "Protected with 2FA OTP verification, real-time AML/fraud screening, and instant virtual cards for safe domestic and international spending.",
      ctaLabel: "OPEN ACCOUNT",
      ctaTo: "/auth" as const,
    },
  ];
  const activeSlide = heroSlides[heroSlide] ?? heroSlides[0]!;

  return (
    <PageShell hideHeader>
      {/* Signature Curved Split Hero Card matching user design */}
      <section className="relative overflow-hidden bg-[#1B2746] px-4 py-8 sm:px-6 lg:py-12">
        {/* Decorative geometric shapes on the dark navy backdrop */}
        <div className="pointer-events-none absolute -top-10 right-[22%] h-44 w-44 rounded-full bg-[#A59CD8]/45" />
        <div className="pointer-events-none absolute top-4 right-[20%] h-24 w-24 rounded-full border-4 border-[#F0C24B]/80" />
        <div className="pointer-events-none absolute top-6 left-[48%] h-14 w-14 rotate-45 border-2 border-[#F0C24B]/70" />
        <div className="pointer-events-none absolute -bottom-16 left-[18%] h-40 w-40 rounded-full bg-[#A59CD8]/40" />
        <div className="pointer-events-none absolute -bottom-8 left-[31%] h-16 w-16 rotate-45 border-2 border-[#F0C24B]/70" />

        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[26px] bg-white shadow-[0_28px_80px_rgba(8,14,32,0.55)]">
          {/* Flowing Curved Blue-to-White Split Background */}
          <div className="relative min-h-[540px] lg:min-h-[600px] bg-white">
            {/* Desktop Royal Blue Curved Left Shape */}
            <svg
              viewBox="0 0 1200 640"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 hidden h-full w-full lg:block"
            >
              <path
                d="M0,0 L975,0 C820,85 500,155 495,300 C490,425 585,540 620,640 L0,640 Z"
                fill="#244B9A"
              />
            </svg>
            {/* Mobile Royal Blue background */}
            <div className="absolute inset-0 bg-[#244B9A] lg:hidden" />

            {/* Top Navigation Bar inside the Card */}
            <div className="relative z-20 flex items-center justify-between px-6 pt-6 sm:px-10">
              <div className="flex items-center gap-2 sm:gap-5">
                <nav className="hidden md:flex items-center gap-2 sm:gap-4">
                  {NAV.map((item, idx) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      className={`rounded-full px-4 py-1.5 text-xs font-semibold tracking-wider transition-all ${
                        idx === 0
                          ? "border border-white/50 text-white bg-white/10"
                          : "text-white/85 hover:text-white hover:bg-white/10"
                      }`}
                    >
                      {item.label}
                    </Link>
                  ))}
                </nav>

                <button
                  type="button"
                  className="md:hidden text-white p-1.5 rounded-full border border-white/30"
                  onClick={() => setMobileMenu((v) => !v)}
                  aria-label="Toggle menu"
                >
                  {mobileMenu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                </button>
              </div>

              <div className="flex items-center gap-4">
                <Link
                  to="/contact"
                  aria-label="Contact Summit Bank"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#244B9A] shadow-md transition-transform hover:scale-105"
                >
                  <Mail className="h-4 w-4" />
                </Link>

                {currentUser ? (
                  <Link
                    to="/banking"
                    className="inline-flex items-center gap-2 rounded-full border border-[#244B9A]/40 bg-white lg:bg-transparent px-5 py-1.5 text-xs font-bold tracking-wider text-[#244B9A] transition-colors hover:bg-[#244B9A] hover:text-white"
                  >
                    <User className="h-3.5 w-3.5" />
                    <span>PORTAL</span>
                  </Link>
                ) : (
                  <Link
                    to="/auth"
                    className="inline-flex items-center gap-2 rounded-full border border-[#244B9A]/40 bg-white lg:bg-transparent px-5 py-1.5 text-xs font-bold tracking-wider text-[#244B9A] transition-colors hover:bg-[#244B9A] hover:text-white"
                  >
                    <User className="h-3.5 w-3.5" />
                    <span>LOGIN</span>
                  </Link>
                )}
              </div>
            </div>

            {/* Mobile dropdown */}
            {mobileMenu && (
              <div className="relative z-30 mx-6 mt-3 rounded-xl bg-[#1B2746]/95 p-3 md:hidden space-y-1">
                {NAV.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenu(false)}
                    className="block rounded-lg px-3 py-2 text-xs font-semibold tracking-wider text-white hover:bg-white/10"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            )}

            {/* Split Hero Content */}
            <div className="relative z-10 grid lg:grid-cols-12 items-center px-6 py-10 sm:px-10 lg:py-12 gap-8">
              {/* Left Royal Blue Column */}
              <div className="lg:col-span-6 text-white space-y-6 lg:pr-10">
                <div>
                  <h1 className="text-4xl sm:text-5xl font-bold tracking-tight lowercase">
                    {activeSlide.title}
                  </h1>
                  <h2 className="mt-5 text-lg sm:text-xl font-medium text-white/95">
                    {activeSlide.subtitle}
                  </h2>
                  <p className="mt-2.5 max-w-md text-xs sm:text-sm leading-relaxed text-white/75">
                    {activeSlide.body}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    to={activeSlide.ctaTo}
                    className="inline-flex items-center gap-3 rounded-full border border-white/50 px-6 py-2 text-xs font-semibold tracking-wider text-white transition-all hover:bg-white hover:text-[#244B9A]"
                  >
                    <span>{activeSlide.ctaLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>

                  {!currentUser && (
                    <Link
                      to="/auth"
                      search={{ mode: "register" }}
                      className="inline-flex items-center gap-2 rounded-full bg-[#0E8A8C] px-6 py-2 text-xs font-semibold tracking-wider text-white transition-colors hover:bg-[#0B7476]"
                    >
                      <span>OPEN ACCOUNT</span>
                    </Link>
                  )}
                </div>

                {/* 3 Bottom Square Icon Buttons matching mockup */}
                <div className="flex items-center gap-4 pt-4">
                  <button
                    type="button"
                    onClick={() => setHeroSlide(0)}
                    title="Core Banking Overview"
                    className={`flex h-14 w-14 items-center justify-center rounded-xl border transition-all ${
                      heroSlide === 0
                        ? "border-white bg-white/15 shadow-sm"
                        : "border-white/35 bg-white/5 hover:bg-white/10"
                    }`}
                  >
                    <BarChart3 className="h-6 w-6 text-white" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeroSlide(1)}
                    title="Savings & Yield Rates"
                    className={`flex h-14 w-14 items-center justify-center rounded-xl border transition-all ${
                      heroSlide === 1
                        ? "border-white bg-white/15 shadow-sm"
                        : "border-white/35 bg-white/5 hover:bg-white/10"
                    }`}
                  >
                    <PieChart className="h-6 w-6 text-white" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeroSlide(2)}
                    title="Security & Global FX"
                    className={`flex h-14 w-14 items-center justify-center rounded-xl border transition-all ${
                      heroSlide === 2
                        ? "border-white bg-white/15 shadow-sm"
                        : "border-white/35 bg-white/5 hover:bg-white/10"
                    }`}
                  >
                    <Check className="h-6 w-6 text-white" />
                  </button>
                </div>
              </div>

              {/* Right White Column with Teal BANK Illustration + Pagination Dots */}
              <div className="lg:col-span-6 flex items-center justify-center lg:justify-end gap-6 rounded-2xl bg-white p-6 lg:bg-transparent lg:p-0">
                <div className="flex-1 flex flex-col items-center justify-center">
                  <BankHeroIllustration className="w-full max-w-[330px]" />
                  <div className="mt-2 flex flex-wrap justify-center gap-3 text-xs text-[#244B9A] font-semibold">
                    <span className="rounded-full bg-[#EEF3FB] px-3 py-1">
                      Savings {state.config.interestRates.savingsApy}% APY
                    </span>
                    <span className="rounded-full bg-[#E8F6F6] text-[#0E8A8C] px-3 py-1">
                      Fixed Deposit {fdApy}% APY
                    </span>
                    <span className="rounded-full bg-[#EEF3FB] px-3 py-1">
                      {state.config.supportedCurrencies.length} Currencies
                    </span>
                  </div>
                </div>

                {/* Vertical 3-Dot Slide Switcher on the far right */}
                <div className="hidden sm:flex flex-col items-center gap-3 pr-1">
                  {[0, 1, 2].map((idx) => (
                    <button
                      key={idx}
                      type="button"
                      aria-label={`Hero slide ${idx + 1}`}
                      onClick={() => setHeroSlide(idx)}
                      className={`h-2.5 w-2.5 rounded-full transition-all ${
                        heroSlide === idx
                          ? "bg-[#244B9A] scale-110"
                          : "border-2 border-[#244B9A]/60 bg-transparent hover:border-[#244B9A]"
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Banking Products Grid */}
      <section className="py-16 lg:py-20 bg-background">
        <div className="container-page">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
            <div className="max-w-2xl">
              <p className="eyebrow">Banking Products</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight">Everything you need in one financial platform</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                From everyday checking and virtual cards to multi-currency wires and commercial lending, every product connects directly to your real-time ledger.
              </p>
            </div>
            <Button asChild variant="outline" className="rounded-full">
              <Link to="/services">
                Compare All Products <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {BANK_SERVICES.map((svc) => {
              const Icon = SERVICE_ICONS[svc.slug] ?? Landmark;
              return (
                <Card key={svc.slug} className="flex flex-col justify-between rounded-2xl border-border/80 shadow-xs">
                  <CardHeader>
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#244B9A]/10 text-[#244B9A] mb-2">
                      <Icon className="h-5 w-5" />
                    </div>
                    <CardTitle className="text-lg">{svc.title}</CardTitle>
                    <CardDescription>{svc.summary}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <ul className="space-y-1.5 text-xs text-muted-foreground">
                      {svc.highlights.map((h) => (
                        <li key={h} className="flex items-start gap-2">
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#0E8A8C] shrink-0 mt-0.5" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                    <Button asChild variant="link" className="px-0 h-auto text-xs font-semibold text-[#244B9A]">
                      <Link to="/services" hash={svc.slug}>
                        Learn more <ArrowRight className="ml-1 h-3 w-3" />
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Tailored Customer Segments */}
      <section className="py-16 bg-surface border-y border-border">
        <div className="container-page">
          <div className="max-w-2xl mb-10">
            <p className="eyebrow">Who We Serve</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight">Banking tailored to every financial stage</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Whether you are managing household savings, scaling a commercial fleet, or moving funds internationally, Summit Bank adapts to your tier.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {CUSTOMER_SEGMENTS.map((seg) => (
              <Card key={seg.title} className="rounded-2xl">
                <CardHeader>
                  <Badge variant="outline" className="w-fit mb-1 text-[11px] rounded-full text-[#0E8A8C] border-[#0E8A8C]/40">
                    {seg.tag}
                  </Badge>
                  <CardTitle className="text-xl">{seg.title}</CardTitle>
                  <CardDescription className="text-sm leading-relaxed">{seg.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm">
                    {seg.perks.map((perk) => (
                      <li key={perk} className="flex items-center gap-2 text-muted-foreground">
                        <CheckCircle2 className="h-4 w-4 text-[#0E8A8C] shrink-0" />
                        <span>{perk}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Financial Calculators */}
      <section className="py-16 bg-background">
        <div className="container-page grid gap-10 lg:grid-cols-5 items-start">
          <div className="lg:col-span-2 space-y-4">
            <p className="eyebrow">Interactive Tools</p>
            <h2 className="text-3xl font-bold tracking-tight">Plan your loan repayment or savings yield</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Estimate monthly loan installments at our live {apr}% personal APR or calculate projected interest earned on a {fdApy}% APY Fixed Deposit before opening an account.
            </p>
            <div className="rounded-2xl border border-border bg-surface p-4 text-xs text-muted-foreground space-y-2">
              <p className="font-semibold text-foreground flex items-center gap-1.5">
                <Calculator className="h-4 w-4 text-[#0E8A8C]" /> Transparent Pricing Guarantee
              </p>
              <p>
                All rates shown are pulled directly from Summit Bank&apos;s live configuration. No hidden origination surprises—your full amortization schedule is generated prior to disbursement.
              </p>
            </div>
          </div>

          <Card className="lg:col-span-3 rounded-2xl">
            <CardContent className="pt-6">
              <Tabs defaultValue="loan">
                <TabsList className="grid w-full grid-cols-2 mb-5">
                  <TabsTrigger value="loan">Loan Payment Estimator</TabsTrigger>
                  <TabsTrigger value="savings">Fixed Deposit Yield</TabsTrigger>
                </TabsList>

                <TabsContent value="loan" className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label>Loan Amount (USD)</Label>
                      <Input type="number" min="500" step="500" value={loanAmt} onChange={(e) => setLoanAmt(e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Repayment Term (Months)</Label>
                      <Input type="number" min="3" max="120" value={loanMonths} onChange={(e) => setLoanMonths(e.target.value)} />
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3 rounded-xl bg-surface border border-border p-4">
                    <div>
                      <p className="text-xs text-muted-foreground">Est. Monthly Payment</p>
                      <p className="text-xl font-bold text-[#244B9A] mt-0.5">{formatMoney(monthlyPayment)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Total Interest ({apr}% APR)</p>
                      <p className="text-lg font-bold mt-0.5">{formatMoney(totalInterest)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Total Repayment</p>
                      <p className="text-lg font-bold mt-0.5">{formatMoney(totalRepayment)}</p>
                    </div>
                  </div>
                  <Button asChild className="w-full rounded-full">
                    <Link to={currentUser ? "/banking" : "/auth"}>
                      Check Your Credit Score &amp; Apply <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                </TabsContent>

                <TabsContent value="savings" className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label>Deposit Principal (USD)</Label>
                      <Input type="number" min="100" step="500" value={savingsDeposit} onChange={(e) => setSavingsDeposit(e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Lock Period (Months)</Label>
                      <Input type="number" min="1" max="60" value={savingsMonths} onChange={(e) => setSavingsMonths(e.target.value)} />
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3 rounded-xl bg-surface border border-border p-4">
                    <div>
                      <p className="text-xs text-muted-foreground">Projected Interest ({fdApy}% APY)</p>
                      <p className="text-xl font-bold text-[#0E8A8C] mt-0.5">+{formatMoney(earnedYield)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Maturity Payout</p>
                      <p className="text-lg font-bold mt-0.5">{formatMoney(dep + earnedYield)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Monthly Interest Accrual</p>
                      <p className="text-lg font-bold mt-0.5">{formatMoney(earnedYield / depMonths)}/mo</p>
                    </div>
                  </div>
                  <Button asChild className="w-full rounded-full">
                    <Link to={currentUser ? "/banking" : "/auth"}>
                      Open a Fixed Deposit Online <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* 4-Step Onboarding Journey */}
      <section className="py-16 bg-[#244B9A] text-white">
        <div className="container-page">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#7BE0DC]">How It Works</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight">Open and fund your account in four clear steps</h2>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {ONBOARDING_STEPS.map((s) => (
              <div key={s.step} className="rounded-2xl border border-white/20 bg-white/10 p-5 space-y-2.5 backdrop-blur-xs">
                <span className="font-mono text-2xl font-bold text-[#7BE0DC]">{s.step}</span>
                <h3 className="text-base font-bold">{s.title}</h3>
                <p className="text-xs leading-relaxed text-white/80">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Live FX & Security Section */}
      <section className="py-16 bg-surface border-y border-border">
        <div className="container-page grid gap-8 lg:grid-cols-2 items-center">
          <div className="space-y-4">
            <p className="eyebrow">Institutional-Grade Security</p>
            <h2 className="text-3xl font-bold tracking-tight">Built on double-entry accounting and real-time protection</h2>
            <p className="text-muted-foreground leading-relaxed">
              Every deposit, withdrawal, transfer, card purchase, and loan disbursement is posted to an immutable double-entry ledger with idempotency protection, automated AML/fraud screening, and two-factor authentication.
            </p>
            <div className="grid sm:grid-cols-2 gap-3 pt-2 text-sm">
              <div className="flex items-center gap-2 font-medium">
                <ShieldCheck className="h-4 w-4 text-[#0E8A8C]" /> Two-Factor OTP Authentication
              </div>
              <div className="flex items-center gap-2 font-medium">
                <Lock className="h-4 w-4 text-[#0E8A8C]" /> Real-Time Fraud &amp; AML Screening
              </div>
              <div className="flex items-center gap-2 font-medium">
                <Landmark className="h-4 w-4 text-[#0E8A8C]" /> Reconciled Double-Entry Ledger
              </div>
              <div className="flex items-center gap-2 font-medium">
                <Building2 className="h-4 w-4 text-[#0E8A8C]" /> {state.branches.length} Physical Branches &amp; ATM Network
              </div>
            </div>
            <div className="pt-2">
              <Button asChild variant="outline" className="rounded-full">
                <Link to="/about">About Summit Bank</Link>
              </Button>
            </div>
          </div>

          <Card className="rounded-2xl">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base">Today&apos;s Foreign Exchange Rates</CardTitle>
                  <CardDescription>Live desk rates available inside Online Banking</CardDescription>
                </div>
                <Badge className="rounded-full bg-[#0E8A8C] text-white">Live</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {state.exchangeRates.slice(0, 6).map((fx) => (
                  <div key={fx.id} className="rounded-xl border border-border bg-surface p-3">
                    <p className="text-xs font-semibold text-muted-foreground">
                      {fx.base} / {fx.quote}
                    </p>
                    <p className="mt-1 font-mono text-base font-bold text-[#244B9A]">{fx.rate.toFixed(4)}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Financial Insights & Guides */}
      <section className="py-16 bg-background">
        <div className="container-page">
          <div className="max-w-2xl mb-10">
            <p className="eyebrow">Financial Education</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight">Banking Insights &amp; Practical Guides</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Clear explanations to help you make informed decisions about yield, international payments, and account security.
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {BANKING_GUIDES.map((g) => (
              <Card key={g.title} className="flex flex-col justify-between rounded-2xl">
                <CardHeader>
                  <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                    <Badge variant="secondary" className="rounded-full">{g.category}</Badge>
                    <span className="flex items-center gap-1">
                      <BookOpen className="h-3.5 w-3.5" /> {g.readTime}
                    </span>
                  </div>
                  <CardTitle className="text-lg leading-snug">{g.title}</CardTitle>
                  <CardDescription className="text-xs leading-relaxed pt-1">{g.summary}</CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-xs text-muted-foreground border-t border-border pt-3">
                    {g.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#0E8A8C] shrink-0 mt-0.5" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Frequently Asked Questions */}
      <section className="py-16 bg-surface border-t border-border">
        <div className="container-page max-w-4xl">
          <div className="text-center mb-10">
            <p className="eyebrow">Questions &amp; Answers</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight">Frequently Asked Banking Questions</h2>
          </div>
          <Accordion type="single" collapsible className="bg-background rounded-2xl border border-border px-6">
            {BANKING_FAQS.map((item, idx) => (
              <AccordionItem key={item.q} value={`faq-${idx}`}>
                <AccordionTrigger className="text-left font-semibold text-sm">{item.q}</AccordionTrigger>
                <AccordionContent className="text-sm text-muted-foreground leading-relaxed">
                  {item.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="py-16 bg-background">
        <div className="container-page flex flex-col md:flex-row items-center justify-between gap-6 rounded-2xl border border-border bg-[#244B9A] text-white p-8 md:p-10">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Ready to start banking with Summit?</h2>
            <p className="text-sm text-white/80 mt-1">
              Create your personal or business profile online and receive an active account number immediately.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {currentUser ? (
              <Button asChild size="lg" className="rounded-full bg-white text-[#244B9A] hover:bg-white/90">
                <Link to="/banking">Open Online Banking</Link>
              </Button>
            ) : (
              <Button asChild size="lg" className="rounded-full bg-white text-[#244B9A] hover:bg-white/90">
                <Link to="/auth" search={{ mode: "register" }}>
                  Open an Account
                </Link>
              </Button>
            )}
            <Button asChild size="lg" variant="outline" className="rounded-full border-white/50 bg-transparent text-white hover:bg-white/10">
              <Link to="/contact">Find a Branch</Link>
            </Button>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
