import { useState } from "react";
import { Send, CalendarClock, RotateCcw, Play } from "lucide-react";
import { formatMoney, useBanking } from "@/lib/banking/store";
import { processTransfer, reverseTransaction } from "@/lib/banking/engine";
import type { TransferKind } from "@/lib/banking/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

export function TransfersPanel() {
  const { state, currentUser, currentCustomer, run, can } = useBanking();
  const isStaff = currentUser?.role !== "customer";
  const accounts = isStaff
    ? state.accounts.filter((a) => a.status === "active")
    : state.accounts.filter((a) => a.customerId === currentCustomer?.id && a.status === "active");
  const myAccountIds = new Set(accounts.map((a) => a.id));
  const visibleTransfers = isStaff
    ? state.transfers
    : state.transfers.filter(
        (tr) => myAccountIds.has(tr.sourceAccountId) || (tr.destinationAccountId && myAccountIds.has(tr.destinationAccountId)),
      );

  const [kind, setKind] = useState<TransferKind>("internal");
  const [sourceAccountId, setSourceAccountId] = useState(accounts[0]?.id ?? "");
  const [destAccountId, setDestAccountId] = useState(state.accounts[1]?.id ?? "");
  const [beneficiaryId, setBeneficiaryId] = useState(state.beneficiaries[0]?.id ?? "");
  const [recipientName, setRecipientName] = useState("External Recipient");
  const [recipientBank, setRecipientBank] = useState("JPMorgan Chase");
  const [recipientAccount, setRecipientAccount] = useState("884120093812");
  const [amount, setAmount] = useState("750");
  const [description, setDescription] = useState("");
  const [scheduledFor, setScheduledFor] = useState("");
  const [recurrence, setRecurrence] = useState<"none" | "weekly" | "monthly">("none");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const srcId = sourceAccountId || accounts[0]?.id;
    if (!srcId) return;
    let rName = recipientName;
    let rBank = recipientBank;
    let rAcct = recipientAccount;
    let dId: string | undefined;
    let bId: string | undefined;

    if (kind === "internal") {
      const dest = state.accounts.find((a) => a.id === destAccountId);
      const cust = state.customers.find((c) => c.id === dest?.customerId);
      dId = dest?.id;
      rName = cust?.fullName ?? "Internal Account";
      rBank = "Summit Core Bank";
      rAcct = dest?.accountNumber ?? "";
    } else if (kind === "beneficiary") {
      const ben = state.beneficiaries.find((b) => b.id === beneficiaryId);
      if (ben) {
        bId = ben.id;
        rName = ben.name;
        rBank = ben.bankName;
        rAcct = ben.accountNumber;
      }
    }

    run((s) =>
      processTransfer(s, {
        kind,
        sourceAccountId: srcId,
        destinationAccountId: dId,
        beneficiaryId: bId,
        recipientName: rName,
        recipientBank: rBank,
        recipientAccount: rAcct,
        amount: Number(amount),
        description,
        scheduledFor: scheduledFor || undefined,
        recurrenceInterval: recurrence,
      }),
    );
    setDescription("");
    setScheduledFor("");
  };

  const executeScheduledNow = (trfId: string) => {
    const trf = state.transfers.find((t) => t.id === trfId);
    if (!trf) return;
    run((s) => {
      const res = processTransfer(s, {
        kind: trf.kind,
        sourceAccountId: trf.sourceAccountId,
        destinationAccountId: trf.destinationAccountId,
        beneficiaryId: trf.beneficiaryId,
        recipientName: trf.recipientName,
        recipientBank: trf.recipientBank,
        recipientAccount: trf.recipientAccount,
        amount: trf.amount,
        description: `Executed scheduled transfer ${trf.reference}`,
      });
      if (!res.ok) return res;
      return {
        ...res,
        state: {
          ...res.state,
          transfers: res.state.transfers.map((x) =>
            x.id === trfId ? { ...x, status: "successful", trackingStage: "settled" } : x,
          ),
        },
      };
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Money Transfer Management</h2>
        <p className="text-sm text-muted-foreground">
          Execute internal, interbank, international wire, mobile money, beneficiary, scheduled, and recurring transfers with real-time tracking and reversal controls.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Send className="h-4 w-4 text-primary" /> Initiate Transfer
            </CardTitle>
            <CardDescription>
              Fees: Interbank ${state.config.fees.interbankTransferFee} · Int&apos;l Wire ${state.config.fees.internationalWireFee} · Mobile ${state.config.fees.mobileMoneyFee}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <Label>Transfer Rail</Label>
                <select
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={kind}
                  onChange={(e) => setKind(e.target.value as TransferKind)}
                >
                  <option value="internal">Internal Transfer (Same Bank)</option>
                  <option value="beneficiary">Saved Beneficiary Transfer</option>
                  <option value="interbank">Interbank Transfer (ACH / Domestic)</option>
                  <option value="international">International Transfer (SWIFT)</option>
                  <option value="mobile_money">Mobile Money Wallet Transfer</option>
                </select>
              </div>
              <div>
                <Label>Source Account</Label>
                <select
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={sourceAccountId}
                  onChange={(e) => setSourceAccountId(e.target.value)}
                >
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.accountNumber} ({a.currency} {a.availableBalance.toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>

              {kind === "internal" && (
                <div>
                  <Label>Destination Account</Label>
                  <select
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    value={destAccountId}
                    onChange={(e) => setDestAccountId(e.target.value)}
                  >
                    {state.accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.accountNumber} ({a.currency})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {kind === "beneficiary" && (
                <div>
                  <Label>Select Saved Beneficiary</Label>
                  <select
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    value={beneficiaryId}
                    onChange={(e) => setBeneficiaryId(e.target.value)}
                  >
                    {state.beneficiaries.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} — {b.bankName} ({b.accountNumber})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {(kind === "interbank" || kind === "international" || kind === "mobile_money") && (
                <>
                  <div>
                    <Label>Recipient Name</Label>
                    <Input value={recipientName} onChange={(e) => setRecipientName(e.target.value)} required />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label>{kind === "mobile_money" ? "Mobile Provider" : "Destination Bank"}</Label>
                      <Input value={recipientBank} onChange={(e) => setRecipientBank(e.target.value)} required />
                    </div>
                    <div>
                      <Label>{kind === "mobile_money" ? "Mobile Number" : "Account / IBAN"}</Label>
                      <Input value={recipientAccount} onChange={(e) => setRecipientAccount(e.target.value)} required />
                    </div>
                  </div>
                </>
              )}

              <div>
                <Label>Amount</Label>
                <Input type="number" min="1" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label>Schedule Date (Optional)</Label>
                  <Input type="date" value={scheduledFor} onChange={(e) => setScheduledFor(e.target.value)} />
                </div>
                <div>
                  <Label>Recurrence</Label>
                  <select
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    value={recurrence}
                    onChange={(e) => setRecurrence(e.target.value as "none" | "weekly" | "monthly")}
                  >
                    <option value="none">One-Time</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                </div>
              </div>

              <div>
                <Label>Reference / Memo</Label>
                <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Invoice #4012" />
              </div>

              <Button type="submit" className="w-full">
                {scheduledFor ? "Schedule Transfer" : "Send Transfer Now"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-primary" /> Transfer Tracking & Scheduled Queue ({visibleTransfers.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border">
            {visibleTransfers.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">No transfers yet.</p>
            ) : visibleTransfers.map((tr) => (
              <div key={tr.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold">{tr.reference}</span>
                    <Badge variant="outline" className="uppercase text-[10px]">{tr.kind.replace("_", " ")}</Badge>
                    <Badge variant={tr.status === "successful" ? "default" : tr.status === "scheduled" ? "secondary" : "destructive"}>
                      {tr.trackingStage}
                    </Badge>
                    {tr.recurrenceInterval && tr.recurrenceInterval !== "none" && (
                      <Badge variant="secondary" className="text-[10px]">Recurring: {tr.recurrenceInterval}</Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    To: <span className="text-foreground font-medium">{tr.recipientName}</span> ({tr.recipientBank} · {tr.recipientAccount})
                    {tr.scheduledFor && ` · Scheduled for ${tr.scheduledFor}`}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-right">
                    <p className="font-bold">{formatMoney(tr.amount, tr.currency)}</p>
                    {tr.fee > 0 && <p className="text-[11px] text-muted-foreground">Fee: {formatMoney(tr.fee, tr.currency)}</p>}
                  </div>
                  {tr.status === "scheduled" && (
                    <Button size="sm" variant="outline" onClick={() => executeScheduledNow(tr.id)}>
                      <Play className="mr-1 h-3 w-3" /> Execute Now
                    </Button>
                  )}
                  {tr.status === "successful" && tr.transactionId && can("transfers.reverse") && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => run((s) => reverseTransaction(s, tr.transactionId!, "Transfer reversal"))}
                    >
                      <RotateCcw className="mr-1 h-3 w-3" /> Reverse
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
