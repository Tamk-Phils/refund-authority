import { useState } from "react";
import { HandCoins, CheckCircle2, XCircle, Banknote, RefreshCw } from "lucide-react";
import { formatMoney, useBanking } from "@/lib/banking/store";
import { applyForLoan, disburseLoan, evaluateCreditScore, recordLoanRepayment } from "@/lib/banking/engine";
import { buildAmortizationSchedule } from "@/lib/banking/seed";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

export function LoansPanel() {
  const { state, currentUser, currentCustomer, run, updateState, can } = useBanking();
  const isStaff = currentUser?.role !== "customer";

  const [customerId, setCustomerId] = useState(currentCustomer?.id ?? state.customers[0]?.id ?? "");
  const [principal, setPrincipal] = useState("15000");
  const [termMonths, setTermMonths] = useState("24");
  const [purpose, setPurpose] = useState("Working Capital & Equipment");
  const [selectedLoanId, setSelectedLoanId] = useState<string | null>(state.loans[0]?.id ?? null);

  const activeCustId = isStaff ? customerId : currentCustomer?.id ?? "";
  const assessment = evaluateCreditScore(state, activeCustId);
  const custAccounts = state.accounts.filter((a) => a.customerId === activeCustId && a.status === "active");
  const visibleLoans = isStaff ? state.loans : state.loans.filter((l) => l.customerId === currentCustomer?.id);
  const selectedLoan = visibleLoans.find((l) => l.id === selectedLoanId) ?? visibleLoans[0];

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    const acct = custAccounts[0];
    if (!acct) return;
    run((s) =>
      applyForLoan(s, {
        customerId: activeCustId,
        disbursementAccountId: acct.id,
        principalAmount: Number(principal),
        termMonths: Number(termMonths),
        purpose,
      }),
    );
  };

  const approveLoan = (loanId: string) => {
    updateState(
      (s) => ({
        ...s,
        loans: s.loans.map((l) =>
          l.id === loanId ? { ...l, status: "approved", reviewedBy: currentUser?.fullName } : l,
        ),
      }),
      "Loan approved. Ready for disbursement.",
    );
  };

  const rejectLoan = (loanId: string) => {
    updateState(
      (s) => ({
        ...s,
        loans: s.loans.map((l) =>
          l.id === loanId
            ? { ...l, status: "rejected", rejectionReason: "Debt-to-income ratio / credit policy threshold", reviewedBy: currentUser?.fullName }
            : l,
        ),
      }),
      "Loan application rejected with reason logged.",
    );
  };

  const restructureLoan = (loanId: string) => {
    updateState(
      (s) => ({
        ...s,
        loans: s.loans.map((l) => {
          if (l.id !== loanId) return l;
          const newTerm = l.termMonths + 12;
          const { monthlyPayment, schedule } = buildAmortizationSchedule(
            l.outstandingBalance,
            Math.max(4.5, l.interestRateApr - 1),
            newTerm,
            new Date().toISOString(),
          );
          return {
            ...l,
            termMonths: newTerm,
            interestRateApr: Math.max(4.5, l.interestRateApr - 1),
            monthlyPayment,
            schedule,
            status: "restructured",
          };
        }),
      }),
      "Loan restructured (+12 months term, -1% APR relief).",
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Loan Management</h2>
        <p className="text-sm text-muted-foreground">
          Credit scoring, eligibility assessment, applications, officer approval/rejection, ledger disbursement, amortization scheduling, repayments, late tracking, and restructuring.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <HandCoins className="h-4 w-4 text-primary" /> Loan Application & Credit Scoring
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-md border border-border bg-surface p-3 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Automated Credit Score</span>
                <span className="font-bold text-sm text-foreground">{assessment.score} / 850 ({assessment.tier})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Eligibility</span>
                <Badge variant={assessment.eligible ? "default" : "destructive"}>
                  {assessment.eligible ? "Pre-Qualified" : "Manual Review"}
                </Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Max Recommended Facility</span>
                <span className="font-semibold">{formatMoney(assessment.maxEligible)}</span>
              </div>
            </div>

            <form onSubmit={handleApply} className="space-y-3">
              {isStaff && (
                <div>
                  <Label>Applicant Customer</Label>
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
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label>Principal ($)</Label>
                  <Input type="number" min="500" value={principal} onChange={(e) => setPrincipal(e.target.value)} required />
                </div>
                <div>
                  <Label>Term (Months)</Label>
                  <Input type="number" min="3" max="120" value={termMonths} onChange={(e) => setTermMonths(e.target.value)} required />
                </div>
              </div>
              <div>
                <Label>Loan Purpose</Label>
                <Input value={purpose} onChange={(e) => setPurpose(e.target.value)} required />
              </div>
              <Button type="submit" className="w-full">Submit Loan Application</Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Loan Portfolio ({visibleLoans.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {visibleLoans.map((loan) => {
              const cust = state.customers.find((c) => c.id === loan.customerId);
              return (
                <div
                  key={loan.id}
                  onClick={() => setSelectedLoanId(loan.id)}
                  className={`cursor-pointer rounded-md border p-3.5 space-y-2 transition-colors ${
                    selectedLoan?.id === loan.id ? "border-primary bg-accent/20" : "border-border"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono font-bold">{loan.loanNumber}</span>
                      <span className="ml-2 text-sm text-muted-foreground">{cust?.fullName}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">Score {loan.creditScore}</Badge>
                      <Badge
                        variant={
                          loan.status === "overdue" || loan.status === "rejected"
                            ? "destructive"
                            : loan.status === "closed"
                              ? "secondary"
                              : "default"
                        }
                      >
                        {loan.status}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex flex-wrap justify-between text-xs text-muted-foreground">
                    <span>
                      Principal: <strong className="text-foreground">{formatMoney(loan.principalAmount)}</strong> @ {loan.interestRateApr}% APR · {loan.termMonths}m
                    </span>
                    <span>
                      Outstanding: <strong className="text-foreground">{formatMoney(loan.outstandingBalance)}</strong> · Monthly: {formatMoney(loan.monthlyPayment)}
                    </span>
                  </div>
                  {loan.rejectionReason && (
                    <p className="text-xs text-destructive">Rejection reason: {loan.rejectionReason}</p>
                  )}

                  <div className="flex flex-wrap gap-1.5 pt-1" onClick={(e) => e.stopPropagation()}>
                    {loan.status === "applied" && can("loans.approve") && (
                      <>
                        <Button size="sm" className="h-7 text-xs" onClick={() => approveLoan(loan.id)}>
                          <CheckCircle2 className="mr-1 h-3 w-3" /> Approve
                        </Button>
                        <Button size="sm" variant="destructive" className="h-7 text-xs" onClick={() => rejectLoan(loan.id)}>
                          <XCircle className="mr-1 h-3 w-3" /> Reject
                        </Button>
                      </>
                    )}
                    {loan.status === "approved" && can("loans.disburse") && (
                      <Button size="sm" className="h-7 text-xs" onClick={() => run((s) => disburseLoan(s, loan.id))}>
                        <Banknote className="mr-1 h-3 w-3" /> Disburse Funds
                      </Button>
                    )}
                    {["active", "overdue", "restructured"].includes(loan.status) && (
                      <>
                        <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => run((s) => recordLoanRepayment(s, loan.id))}>
                          Pay Next Installment ({formatMoney(loan.monthlyPayment)})
                        </Button>
                        {can("loans.approve") && (
                          <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => restructureLoan(loan.id)}>
                            <RefreshCw className="mr-1 h-3 w-3" /> Restructure
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {selectedLoan && selectedLoan.schedule.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Repayment Schedule — {selectedLoan.loanNumber}</CardTitle>
            <CardDescription>First 12 installments showing principal, interest, due date, and payment status</CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border text-left uppercase text-muted-foreground">
                  <th className="pb-2">#</th>
                  <th className="pb-2">Due Date</th>
                  <th className="pb-2 text-right">Principal</th>
                  <th className="pb-2 text-right">Interest</th>
                  <th className="pb-2 text-right">Total Due</th>
                  <th className="pb-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border font-mono">
                {selectedLoan.schedule.slice(0, 12).map((inst) => (
                  <tr key={inst.installmentNumber}>
                    <td className="py-2">{inst.installmentNumber}</td>
                    <td className="py-2">{inst.dueDate}</td>
                    <td className="py-2 text-right">{formatMoney(inst.principalPortion)}</td>
                    <td className="py-2 text-right">{formatMoney(inst.interestPortion)}</td>
                    <td className="py-2 text-right font-semibold">{formatMoney(inst.totalDue)}</td>
                    <td className="py-2 text-right">
                      <Badge variant={inst.status === "paid" ? "default" : inst.status === "overdue" ? "destructive" : "outline"}>
                        {inst.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
