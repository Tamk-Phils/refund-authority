import { useState } from "react";
import { CreditCard, ShieldAlert, RefreshCw, KeyRound, ShoppingBag, Plus } from "lucide-react";
import { formatMoney, useBanking } from "@/lib/banking/store";
import { applyOrIssueCard, processCardPurchase } from "@/lib/banking/engine";
import type { BankCard } from "@/lib/banking/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

export function CardsPanel() {
  const { state, currentUser, currentCustomer, run, updateState } = useBanking();
  const isStaff = currentUser?.role !== "customer";
  const accounts = isStaff
    ? state.accounts.filter((a) => a.status === "active")
    : state.accounts.filter((a) => a.customerId === currentCustomer?.id && a.status === "active");
  const visibleCards = isStaff
    ? state.cards
    : state.cards.filter((c) => c.customerId === currentCustomer?.id);

  const [accountId, setAccountId] = useState(accounts[0]?.id ?? "");
  const [cardType, setCardType] = useState<BankCard["cardType"]>("debit");
  const [dailyLimit, setDailyLimit] = useState("3000");
  const [atmLimit, setAtmLimit] = useState("1000");

  const [simCardId, setSimCardId] = useState(visibleCards[0]?.id ?? "");
  const [merchant, setMerchant] = useState("Amazon Web Services");
  const [purchaseAmt, setPurchaseAmt] = useState("145.00");

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    const targetAcct = accountId || accounts[0]?.id;
    if (!targetAcct) return;
    run((s) =>
      applyOrIssueCard(s, {
        accountId: targetAcct,
        cardType,
        dailyLimit: Number(dailyLimit) || 3000,
        atmLimit: Number(atmLimit) || 1000,
        instantVirtual: cardType === "virtual",
      }),
    );
  };

  const handlePurchase = (e: React.FormEvent) => {
    e.preventDefault();
    const id = simCardId || visibleCards[0]?.id;
    if (!id) return;
    run((s) => processCardPurchase(s, id, merchant, Number(purchaseAmt)));
  };

  const setCardStatus = (cardId: string, status: BankCard["status"], msg: string) => {
    updateState(
      (s) => ({
        ...s,
        cards: s.cards.map((c) => (c.id === cardId ? { ...c, status } : c)),
      }),
      msg,
    );
  };

  const replaceCard = (card: BankCard) => {
    updateState((s) => ({
      ...s,
      cards: s.cards.map((c) => (c.id === card.id ? { ...c, status: "replaced" } : c)),
    }));
    run((s) =>
      applyOrIssueCard(s, {
        accountId: card.accountId,
        cardType: card.cardType,
        dailyLimit: card.dailyLimit,
        atmLimit: card.atmLimit,
        instantVirtual: true,
      }),
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Card Management</h2>
        <p className="text-sm text-muted-foreground">
          Apply, issue, activate, freeze/block, replace cards, reset PINs, configure daily/ATM limits, generate instant virtual cards, and process card transactions.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Plus className="h-4 w-4 text-primary" /> Card Application / Virtual Card
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleApply} className="space-y-3">
                <div>
                  <Label>Linked Account</Label>
                  <select
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    value={accountId}
                    onChange={(e) => setAccountId(e.target.value)}
                  >
                    {accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.accountNumber} ({a.currency})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label>Card Product</Label>
                  <select
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    value={cardType}
                    onChange={(e) => setCardType(e.target.value as BankCard["cardType"])}
                  >
                    <option value="debit">Physical Debit Card</option>
                    <option value="credit">Corporate / Personal Credit Card</option>
                    <option value="virtual">Instant Virtual Card (Online)</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label>Daily Spend Limit</Label>
                    <Input type="number" value={dailyLimit} onChange={(e) => setDailyLimit(e.target.value)} />
                  </div>
                  <div>
                    <Label>ATM Limit</Label>
                    <Input type="number" value={atmLimit} onChange={(e) => setAtmLimit(e.target.value)} />
                  </div>
                </div>
                <Button type="submit" className="w-full">
                  {cardType === "virtual" ? "Create Virtual Card" : "Submit Card Application"}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <ShoppingBag className="h-4 w-4 text-primary" /> Card Transaction Simulator
              </CardTitle>
              <CardDescription>Test real-time card purchase & daily limit enforcement</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handlePurchase} className="space-y-3">
                <div>
                  <Label>Card</Label>
                  <select
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    value={simCardId}
                    onChange={(e) => setSimCardId(e.target.value)}
                  >
                    {visibleCards.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.maskedPan} ({c.cardType} · {c.status})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label>Merchant</Label>
                  <Input value={merchant} onChange={(e) => setMerchant(e.target.value)} required />
                </div>
                <div>
                  <Label>Amount ($)</Label>
                  <Input type="number" min="1" step="0.01" value={purchaseAmt} onChange={(e) => setPurchaseAmt(e.target.value)} required />
                </div>
                <Button type="submit" variant="secondary" className="w-full">Authorize Purchase</Button>
              </form>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2 grid gap-4 sm:grid-cols-2 content-start">
          {visibleCards.map((card) => (
            <Card key={card.id} className="overflow-hidden">
              <div className="bg-ink text-ink-foreground p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-widest text-ink-muted">
                    Summit {card.cardType} Card
                  </span>
                  <Badge variant={card.status === "active" ? "default" : "destructive"}>{card.status}</Badge>
                </div>
                <p className="font-mono text-lg tracking-wider">{card.maskedPan}</p>
                <div className="flex items-center justify-between text-xs">
                  <div>
                    <p className="text-[10px] text-ink-muted uppercase">Cardholder</p>
                    <p className="font-semibold">{card.cardholderName}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-ink-muted uppercase">Expires</p>
                    <p className="font-mono">
                      {String(card.expiryMonth).padStart(2, "0")}/{String(card.expiryYear).slice(-2)}
                    </p>
                  </div>
                </div>
              </div>
              <CardContent className="pt-3 space-y-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Spent Today / Daily Limit</span>
                  <span className="font-semibold">
                    {formatMoney(card.spentToday)} / {formatMoney(card.dailyLimit)}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {card.status === "requested" && (
                    <Button size="sm" className="h-7 text-xs" onClick={() => setCardStatus(card.id, "issued", "Card issued.")}>
                      Issue Card
                    </Button>
                  )}
                  {(card.status === "issued" || card.status === "blocked_temp") && (
                    <Button size="sm" className="h-7 text-xs" onClick={() => setCardStatus(card.id, "active", "Card activated.")}>
                      <CreditCard className="mr-1 h-3 w-3" /> Activate
                    </Button>
                  )}
                  {card.status === "active" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs"
                      onClick={() => setCardStatus(card.id, "blocked_temp", "Card temporarily blocked.")}
                    >
                      <ShieldAlert className="mr-1 h-3 w-3" /> Temp Block
                    </Button>
                  )}
                  {card.status !== "replaced" && card.status !== "blocked_perm" && (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs"
                        onClick={() =>
                          updateState(
                            (s) => ({
                              ...s,
                              cards: s.cards.map((c) =>
                                c.id === card.id ? { ...c, pinHash: String(Math.floor(1000 + Math.random() * 9000)) } : c,
                              ),
                            }),
                            `Secure PIN reset completed for card ending ${card.last4}.`,
                          )
                        }
                      >
                        <KeyRound className="mr-1 h-3 w-3" /> Reset PIN
                      </Button>
                      <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => replaceCard(card)}>
                        <RefreshCw className="mr-1 h-3 w-3" /> Replace
                      </Button>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
