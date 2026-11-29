import { useState, type FormEvent } from "react";
import { BadgeDollarSign, CircleCheck, FileClock, ShieldAlert } from "lucide-react";
import { formatMoney, useBanking } from "@/lib/banking/store";
import {
  processRefundPayout,
  submitRefundClaim,
  updateRefundClaimStage,
} from "@/lib/banking/engine";
import type { RefundClaimType, RefundStage } from "@/lib/banking/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const CLAIM_TYPES: { value: RefundClaimType; label: string }[] = [
  { value: "card_chargeback", label: "Card payment dispute" },
  { value: "unauthorized_transfer", label: "Unauthorized transfer" },
  { value: "wire_recall", label: "Wire recall" },
  { value: "merchant_dispute", label: "Merchant dispute" },
  { value: "atm_dispense_error", label: "ATM cash issue" },
  { value: "investment_fraud", label: "Investment fraud" },
  { value: "crypto_tracing", label: "Digital asset tracing" },
];

const REVIEW_STAGES: RefundStage[] = [
  "under_review",
  "dispute_filed",
  "negotiation",
  "declined",
  "closed",
];

const stageLabel = (stage: RefundStage) => stage.replaceAll("_", " ");

export function RefundsPanel() {
  const { state, currentUser, currentCustomer, run, can } = useBanking();
  const isStaff = currentUser?.role !== "customer";
  const accounts = state.accounts.filter(
    (account) =>
      account.status === "active" &&
      (account.customerId === currentCustomer?.id ||
        account.jointHolderCustomerId === currentCustomer?.id),
  );
  const accountIds = new Set(accounts.map((account) => account.id));
  const customerTransactions = state.transactions.filter(
    (transaction) =>
      (transaction.sourceAccountId && accountIds.has(transaction.sourceAccountId)) ||
      (transaction.destinationAccountId && accountIds.has(transaction.destinationAccountId)),
  );
  const claims = state.refundClaims
    .filter((claim) => isStaff || claim.customerId === currentCustomer?.id)
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt));

  const [claimType, setClaimType] = useState<RefundClaimType>("card_chargeback");
  const [payoutAccountId, setPayoutAccountId] = useState(accounts[0]?.id ?? "");
  const [transactionId, setTransactionId] = useState("");
  const [amountLost, setAmountLost] = useState("");
  const [incidentDate, setIncidentDate] = useState("");
  const [paymentRail, setPaymentRail] = useState("");
  const [counterpartyName, setCounterpartyName] = useState("");
  const [externalReference, setExternalReference] = useState("");
  const [evidenceSummary, setEvidenceSummary] = useState("");
  const [reviewNote, setReviewNote] = useState("");
  const [nextStages, setNextStages] = useState<Record<string, RefundStage>>({});
  const [payoutAmounts, setPayoutAmounts] = useState<Record<string, string>>({});

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!currentCustomer) return;
    const result = run((bankingState) =>
      submitRefundClaim(bankingState, {
        customerId: currentCustomer.id,
        payoutAccountId,
        disputedTransactionId: transactionId || undefined,
        claimType,
        amountLost: Number(amountLost),
        incidentDate,
        paymentRail,
        counterpartyName,
        externalReference,
        evidenceSummary,
      }),
    );
    if (!result.ok) return;
    setAmountLost("");
    setIncidentDate("");
    setPaymentRail("");
    setCounterpartyName("");
    setExternalReference("");
    setEvidenceSummary("");
    setTransactionId("");
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Refunds & Disputes</h2>
        <p className="text-sm text-muted-foreground">
          Submit a disputed payment, follow its review, and view any account credit issued.
        </p>
      </div>

      {!isStaff && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldAlert className="h-4 w-4 text-primary" /> Start a refund claim
            </CardTitle>
            <CardDescription>
              Share the transaction details and a clear description of what happened.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="refund-type">Reason</Label>
                <select
                  id="refund-type"
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={claimType}
                  onChange={(event) => setClaimType(event.target.value as RefundClaimType)}
                >
                  {CLAIM_TYPES.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="refund-account">Refund account</Label>
                <select
                  id="refund-account"
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={payoutAccountId}
                  onChange={(event) => setPayoutAccountId(event.target.value)}
                  required
                >
                  {accounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.accountNumber} · {account.currency}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="refund-transaction">Related transaction (optional)</Label>
                <select
                  id="refund-transaction"
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={transactionId}
                  onChange={(event) => setTransactionId(event.target.value)}
                >
                  <option value="">Not listed</option>
                  {customerTransactions.map((transaction) => (
                    <option key={transaction.id} value={transaction.id}>
                      {transaction.reference} ·{" "}
                      {formatMoney(transaction.amount, transaction.currency)} ·{" "}
                      {transaction.description}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="refund-amount">Amount disputed</Label>
                <Input
                  id="refund-amount"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={amountLost}
                  onChange={(event) => setAmountLost(event.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="incident-date">Incident date</Label>
                <Input
                  id="incident-date"
                  type="date"
                  max={new Date().toISOString().slice(0, 10)}
                  value={incidentDate}
                  onChange={(event) => setIncidentDate(event.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="payment-rail">Payment method</Label>
                <Input
                  id="payment-rail"
                  value={paymentRail}
                  onChange={(event) => setPaymentRail(event.target.value)}
                  placeholder="Debit card ending 1234"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="counterparty">Merchant or recipient</Label>
                <Input
                  id="counterparty"
                  value={counterpartyName}
                  onChange={(event) => setCounterpartyName(event.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="external-reference">Merchant / payment reference (optional)</Label>
                <Input
                  id="external-reference"
                  value={externalReference}
                  onChange={(event) => setExternalReference(event.target.value)}
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="refund-evidence">What happened?</Label>
                <textarea
                  id="refund-evidence"
                  className="min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={evidenceSummary}
                  onChange={(event) => setEvidenceSummary(event.target.value)}
                  maxLength={2000}
                  required
                />
              </div>
              <Button type="submit" className="sm:col-span-2" disabled={!accounts.length}>
                Submit refund claim
              </Button>
              {!accounts.length && (
                <p className="text-xs text-destructive sm:col-span-2">
                  An active account is required to receive a refund.
                </p>
              )}
            </form>
          </CardContent>
        </Card>
      )}

      <section className="space-y-3" aria-label="Refund claim history">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-lg font-semibold">{isStaff ? "Claims queue" : "Your claims"}</h3>
          <Badge variant="outline">
            {claims.length} {claims.length === 1 ? "claim" : "claims"}
          </Badge>
        </div>
        {claims.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              No refund claims yet.
            </CardContent>
          </Card>
        ) : (
          claims.map((claim) => {
            const customer = state.customers.find((item) => item.id === claim.customerId);
            const remaining = Math.max(
              0,
              Number((claim.amountLost - claim.amountRefunded).toFixed(2)),
            );
            const defaultStage = claim.stage === "submitted" ? "under_review" : "negotiation";
            const nextStage = nextStages[claim.id] ?? defaultStage;
            const linkedTransaction = state.transactions.find(
              (item) => item.id === claim.disputedTransactionId,
            );
            return (
              <Card key={claim.id}>
                <CardHeader className="gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1">
                    <CardTitle className="flex flex-wrap items-center gap-2 text-base">
                      {claim.claimNumber}
                      <Badge
                        variant={
                          claim.stage === "refunded"
                            ? "default"
                            : claim.stage === "declined"
                              ? "destructive"
                              : "secondary"
                        }
                      >
                        {stageLabel(claim.stage)}
                      </Badge>
                    </CardTitle>
                    <CardDescription>
                      {CLAIM_TYPES.find((type) => type.value === claim.claimType)?.label ??
                        stageLabel(claim.claimType)}{" "}
                      · Submitted {new Date(claim.createdAt).toLocaleDateString()}
                    </CardDescription>
                    {isStaff && (
                      <p className="text-xs text-muted-foreground">
                        Customer: {customer?.fullName ?? "Unknown"} · {customer?.email}
                      </p>
                    )}
                  </div>
                  <div className="sm:text-right">
                    <p className="font-display text-lg font-bold">
                      {formatMoney(claim.amountLost, claim.currency)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatMoney(claim.amountRefunded, claim.currency)} refunded
                    </p>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-2 text-sm sm:grid-cols-2">
                    <p>
                      <span className="text-muted-foreground">Merchant / recipient:</span>{" "}
                      {claim.counterpartyName}
                    </p>
                    <p>
                      <span className="text-muted-foreground">Payment method:</span>{" "}
                      {claim.paymentRail}
                    </p>
                    <p>
                      <span className="text-muted-foreground">Incident date:</span>{" "}
                      {claim.incidentDate}
                    </p>
                    <p>
                      <span className="text-muted-foreground">Payout account:</span>{" "}
                      {state.accounts.find((account) => account.id === claim.payoutAccountId)
                        ?.accountNumber ?? "Unavailable"}
                    </p>
                    {linkedTransaction && (
                      <p className="sm:col-span-2">
                        <span className="text-muted-foreground">Transaction:</span>{" "}
                        {linkedTransaction.reference} · {linkedTransaction.description}
                      </p>
                    )}
                    {claim.externalReference && (
                      <p className="sm:col-span-2">
                        <span className="text-muted-foreground">External reference:</span>{" "}
                        {claim.externalReference}
                      </p>
                    )}
                    <p className="sm:col-span-2 whitespace-pre-wrap">
                      <span className="text-muted-foreground">Details:</span>{" "}
                      {claim.evidenceSummary}
                    </p>
                  </div>

                  <div className="border-t border-border pt-3">
                    <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold">
                      <FileClock className="h-4 w-4 text-primary" /> Claim updates
                    </h4>
                    <ol className="space-y-3">
                      {claim.updates.map((update) => (
                        <li key={update.id} className="border-l-2 border-primary/25 pl-3">
                          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-xs">
                            <span className="font-semibold">{update.title}</span>
                            <time className="text-muted-foreground">
                              {new Date(update.createdAt).toLocaleString()}
                            </time>
                          </div>
                          <p className="mt-1 text-sm text-muted-foreground">{update.notes}</p>
                          <p className="mt-1 text-[11px] text-muted-foreground">
                            {update.authorName}
                          </p>
                        </li>
                      ))}
                    </ol>
                  </div>

                  {isStaff &&
                    (can("refunds.manage") || can("refunds.approve")) &&
                    !["refunded", "declined", "closed"].includes(claim.stage) && (
                      <div className="grid gap-3 border-t border-border pt-4 lg:grid-cols-2">
                        <div className="space-y-2">
                          <Label htmlFor={`stage-${claim.id}`}>Update review status</Label>
                          <select
                            id={`stage-${claim.id}`}
                            className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                            value={nextStage}
                            onChange={(event) =>
                              setNextStages((current) => ({
                                ...current,
                                [claim.id]: event.target.value as RefundStage,
                              }))
                            }
                          >
                            {REVIEW_STAGES.map((stage) => (
                              <option key={stage} value={stage}>
                                {stageLabel(stage)}
                              </option>
                            ))}
                          </select>
                          <Input
                            aria-label="Review note"
                            value={reviewNote}
                            onChange={(event) => setReviewNote(event.target.value)}
                            placeholder="Add a customer-visible review note"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            className="w-full"
                            disabled={!reviewNote.trim()}
                            onClick={() =>
                              run((bankingState) =>
                                updateRefundClaimStage(
                                  bankingState,
                                  claim.id,
                                  nextStage,
                                  reviewNote,
                                ),
                              )
                            }
                          >
                            Save status update
                          </Button>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor={`payout-${claim.id}`}>
                            Issue account payout · Remaining{" "}
                            {formatMoney(remaining, claim.currency)}
                          </Label>
                          <Input
                            id={`payout-${claim.id}`}
                            type="number"
                            min="0.01"
                            max={remaining}
                            step="0.01"
                            value={payoutAmounts[claim.id] ?? (remaining ? String(remaining) : "")}
                            onChange={(event) =>
                              setPayoutAmounts((current) => ({
                                ...current,
                                [claim.id]: event.target.value,
                              }))
                            }
                          />
                          <Button
                            type="button"
                            className="w-full"
                            disabled={
                              !can("refunds.approve") ||
                              Number(payoutAmounts[claim.id] ?? remaining) <= 0 ||
                              Number(payoutAmounts[claim.id] ?? remaining) > remaining
                            }
                            onClick={() =>
                              run((bankingState) =>
                                processRefundPayout(
                                  bankingState,
                                  claim.id,
                                  Number(payoutAmounts[claim.id] ?? remaining),
                                ),
                              )
                            }
                          >
                            <BadgeDollarSign className="mr-2 h-4 w-4" /> Post refund payout
                          </Button>
                        </div>
                      </div>
                    )}
                  {claim.stage === "refunded" && (
                    <p className="flex items-center gap-2 border-t border-border pt-3 text-sm font-medium text-primary">
                      <CircleCheck className="h-4 w-4" /> Refund credited to the selected account.
                    </p>
                  )}
                </CardContent>
              </Card>
            );
          })
        )}
      </section>
    </div>
  );
}
