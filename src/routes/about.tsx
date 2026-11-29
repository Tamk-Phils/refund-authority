import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldCheck, Landmark, Building2, Scale, Users, ArrowRight, CheckCircle2 } from "lucide-react";
import { PageHero, PageShell } from "@/components/page-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BANK_MILESTONES, LEADERSHIP_TEAM } from "@/lib/site-data";
import { ROLE_DEFINITIONS } from "@/lib/banking/rbac";
import { useBanking } from "@/lib/banking/store";
import teamBoardroom from "@/assets/team-boardroom.jpg";

export const Route = createFileRoute("/about")({
  component: AboutPage,
  head: () => ({
    meta: [
      { title: "About Summit Bank — Governance, Security & Branches" },
      {
        name: "description",
        content:
          "Learn about Summit Bank's mission, leadership, double-entry ledger architecture, regulatory compliance, and physical branch network.",
      },
    ],
  }),
});

function AboutPage() {
  const { state } = useBanking();

  return (
    <PageShell>
      <PageHero
        eyebrow="About Summit Bank"
        title="Transparent, modern banking engineered for trust."
        intro="Summit Bank combines full-service personal and commercial banking with an institutional double-entry ledger, real-time compliance monitoring, and 24/7 digital self-service."
        image={teamBoardroom}
        alt="Summit Bank Leadership"
      />

      {/* Core Pillars */}
      <section className="py-16 bg-background">
        <div className="container-page space-y-10">
          <div className="max-w-3xl">
            <p className="eyebrow">Our Mission</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight">
              Financial infrastructure that puts clarity and accountability first
            </h2>
            <p className="mt-3 text-muted-foreground leading-relaxed">
              We founded Summit Bank to bridge the gap between legacy branch banking and modern digital platforms. Customers deserve instant visibility into every dollar, fair rates on savings and credit, and human support at physical branches whenever it matters.
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <Landmark className="h-6 w-6 text-primary mb-2" />
                <CardTitle className="text-lg">Double-Entry Core Ledger</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground leading-relaxed">
                Every customer transaction creates balanced, immutable debit and credit journal entries with idempotency protection and real-time trial-balance reconciliation.
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <ShieldCheck className="h-6 w-6 text-primary mb-2" />
                <CardTitle className="text-lg">KYC, AML &amp; Fraud Protection</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground leading-relaxed">
                Multi-factor authentication, automated velocity and threshold screening, customer due diligence (CDD) scoring, and full audit trails protect every account.
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <Scale className="h-6 w-6 text-primary mb-2" />
                <CardTitle className="text-lg">Role-Based Governance</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground leading-relaxed">
                Strict separation of duties across tellers, loan officers, branch managers, accountants, compliance auditors, and bank administrators ensures operational integrity.
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Bank Milestones Timeline */}
      <section className="py-16 bg-surface border-y border-border">
        <div className="container-page">
          <div className="max-w-2xl mb-10">
            <p className="eyebrow">Our Journey</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight">Key Institutional Milestones</h2>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {BANK_MILESTONES.map((m) => (
              <Card key={m.year}>
                <CardHeader className="pb-2">
                  <span className="font-mono text-2xl font-bold text-primary">{m.year}</span>
                  <CardTitle className="text-base pt-1">{m.title}</CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-muted-foreground leading-relaxed">
                  {m.detail}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Executive Leadership */}
      <section className="py-16 bg-background">
        <div className="container-page">
          <div className="max-w-2xl mb-10">
            <p className="eyebrow">Governance &amp; Leadership</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight">Experienced banking and compliance leaders</h2>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {LEADERSHIP_TEAM.map((exec) => (
              <Card key={exec.name}>
                <CardHeader>
                  <CardTitle className="text-base">{exec.name}</CardTitle>
                  <CardDescription className="text-xs font-semibold text-primary">{exec.role}</CardDescription>
                </CardHeader>
                <CardContent className="text-xs text-muted-foreground leading-relaxed">
                  {exec.bio}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Operational Separation of Duties */}
      <section className="py-16 bg-surface border-y border-border">
        <div className="container-page">
          <div className="max-w-2xl mb-8">
            <p className="eyebrow">Internal Controls</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight">8-Role Separation of Duties</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Every action inside Summit Bank is governed by strict role-based access control so no single operator can bypass review, lending, or audit checks.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Object.values(ROLE_DEFINITIONS).map((r) => (
              <div key={r.code} className="rounded-md border border-border bg-background p-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm">{r.label}</span>
                  <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">{r.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Physical Branch Network */}
      <section className="py-16 bg-background">
        <div className="container-page">
          <div className="max-w-2xl mb-10">
            <p className="eyebrow">Branch Network</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight">Serving customers online and in person</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Visit any of our physical branches for counter deposits, cash withdrawals, loan consultations, or business treasury services.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {state.branches.map((branch) => (
              <Card key={branch.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-primary">{branch.branchCode}</span>
                    <Badge variant="outline">{branch.status}</Badge>
                  </div>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-muted-foreground" /> {branch.name}
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground space-y-1.5">
                  <p>{branch.address}</p>
                  <p>{branch.city}</p>
                  <p className="pt-2 text-foreground font-medium">{branch.phone}</p>
                  <p className="text-xs">{branch.email}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="py-16 bg-surface border-t border-border">
        <div className="container-page flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <Users className="h-8 w-8 text-primary shrink-0 mt-1" />
            <div>
              <h3 className="text-xl font-bold">Open an account or speak with a banker</h3>
              <p className="text-sm text-muted-foreground mt-1">
                Start banking online today or reach out to our branch support team.
              </p>
            </div>
          </div>
          <div className="flex gap-3">
            <Button asChild>
              <Link to="/auth" search={{ mode: "register" }}>
                Open Account <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/contact">Contact Us</Link>
            </Button>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
