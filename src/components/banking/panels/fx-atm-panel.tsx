import { useState } from "react";
import { ArrowLeftRight, MonitorSmartphone, Banknote, AlertTriangle, Plus } from "lucide-react";
import { formatMoney, useBanking } from "@/lib/banking/store";
import { convertCurrency, processWithdrawal } from "@/lib/banking/engine";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function FxAtmPanel() {
  const { state, run, updateState, can } = useBanking();
  const activeAccounts = state.accounts.filter((a) => a.status === "active");

  // FX state
  const [srcAcctId, setSrcAcctId] = useState(activeAccounts[0]?.id ?? "");
  const [toCurrency, setToCurrency] = useState("EUR");
  const [fxAmount, setFxAmount] = useState("1000");

  // ATM Simulator & Registration state
  const [simAtmId, setSimAtmId] = useState(state.atms[0]?.id ?? "");
  const [simAcctId, setSimAcctId] = useState(activeAccounts[0]?.id ?? "");
  const [simAmt, setSimAmt] = useState("200");
  const [atmScreen, setAtmScreen] = useState<string>("Insert card / select operation to begin.");
  const [newAtmLoc, setNewAtmLoc] = useState("");

  const srcAcct = activeAccounts.find((a) => a.id === srcAcctId) ?? activeAccounts[0];
  const activeRate = state.exchangeRates.find((r) => r.base === srcAcct?.currency && r.quote === toCurrency);
  const matchingDest = activeAccounts.find(
    (a) => a.customerId === srcAcct?.customerId && a.currency === toCurrency,
  );

  const handleConvert = (e: React.FormEvent) => {
    e.preventDefault();
    if (!srcAcct) return;
    run((s) =>
      convertCurrency(s, {
        sourceAccountId: srcAcct.id,
        destinationAccountId: matchingDest?.id,
        toCurrency,
        amount: Number(fxAmount),
      }),
    );
  };

  const handleAtmBalance = () => {
    const a = state.accounts.find((x) => x.id === simAcctId);
    if (!a) return;
    setAtmScreen(
      `BALANCE INQUIRY\nAccount: ${a.accountNumber}\nAvailable: ${formatMoney(a.availableBalance, a.currency)}\nCurrent: ${formatMoney(a.currentBalance, a.currency)}`,
    );
  };

  const handleAtmMini = () => {
    const a = state.accounts.find((x) => x.id === simAcctId);
    if (!a) return;
    const txs = state.transactions
      .filter((t) => t.sourceAccountId === a.id || t.destinationAccountId === a.id)
      .slice(0, 4);
    setAtmScreen(
      `MINI STATEMENT (${a.accountNumber})\n` +
        (txs.length
          ? txs.map((t) => `${t.createdAt.slice(0, 10)} ${t.type} ${formatMoney(t.amount, t.currency)}`).join("\n")
          : "No recent transactions."),
    );
  };

  const handleAtmWithdraw = () => {
    const res = run((s) =>
      processWithdrawal(s, {
        accountId: simAcctId,
        amount: Number(simAmt),
        method: "atm",
        atmId: simAtmId,
      }),
    );
    setAtmScreen(res.ok ? `CASH DISPENSED\n${res.message}\nPlease take your cash and card.` : `ATM DECLINED\n${res.message}`);
  };

  const handleRegisterAtm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAtmLoc.trim()) return;
    updateState(
      (s) => ({
        ...s,
        atms: [
          {
            id: `atm-${Date.now()}`,
            terminalId: `ATM-${Math.floor(100 + Math.random() * 899)}`,
            branchId: s.branches[0]?.id ?? "br-hq",
            location: newAtmLoc.trim(),
            cashAvailable: 50000,
            cashCapacity: 100000,
            status: "online",
            lastReplenishedAt: new Date().toISOString(),
            errorLogs: [],
          },
          ...s.atms,
        ],
      }),
      `Registered new ATM at ${newAtmLoc}`,
    );
    setNewAtmLoc("");
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Foreign Exchange & ATM Management</h2>
        <p className="text-sm text-muted-foreground">
          Multi-currency FX desk with spread/fee calculation, rate administration, and live ATM fleet monitoring, replenishment, error logging, and terminal simulator.
        </p>
      </div>

      <Tabs defaultValue="fx">
        <TabsList>
          <TabsTrigger value="fx">
            <ArrowLeftRight className="mr-2 h-4 w-4" /> Foreign Exchange ({state.exchangeRates.length} pairs)
          </TabsTrigger>
          <TabsTrigger value="atm">
            <MonitorSmartphone className="mr-2 h-4 w-4" /> ATM Fleet & Simulator ({state.atms.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="fx" className="grid gap-6 lg:grid-cols-3 mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Currency Conversion Desk</CardTitle>
              <CardDescription>FX Spread Fee: {state.config.fees.fxSpreadPct}%</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleConvert} className="space-y-3">
                <div>
                  <Label>Source Account</Label>
                  <select
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    value={srcAcctId}
                    onChange={(e) => setSrcAcctId(e.target.value)}
                  >
                    {activeAccounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.accountNumber} ({a.currency} {a.availableBalance.toLocaleString()})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label>Target Currency</Label>
                    <select
                      className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                      value={toCurrency}
                      onChange={(e) => setToCurrency(e.target.value)}
                    >
                      {state.config.supportedCurrencies
                        .filter((c) => c !== srcAcct?.currency)
                        .map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                    </select>
                  </div>
                  <div>
                    <Label>Amount ({srcAcct?.currency})</Label>
                    <Input type="number" min="1" value={fxAmount} onChange={(e) => setFxAmount(e.target.value)} required />
                  </div>
                </div>
                <div className="rounded border border-border bg-surface p-2.5 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span>Exchange Rate</span>
                    <span className="font-mono font-semibold">{activeRate ? activeRate.rate : "N/A"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Estimated Output</span>
                    <span className="font-bold">
                      {activeRate ? formatMoney(Number(fxAmount) * activeRate.rate, toCurrency) : "—"}
                    </span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>FX Fee</span>
                    <span>
                      {formatMoney(Number(fxAmount) * (state.config.fees.fxSpreadPct / 100), srcAcct?.currency)}
                    </span>
                  </div>
                </div>
                <Button type="submit" className="w-full" disabled={!activeRate}>
                  Execute FX Conversion
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">Exchange Rates & Conversion History</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-2 sm:grid-cols-3">
                {state.exchangeRates.map((r) => (
                  <div key={r.id} className="rounded border border-border p-2.5 text-xs flex items-center justify-between">
                    <div>
                      <p className="font-bold">{r.base}/{r.quote}</p>
                      <p className="font-mono text-sm text-primary">{r.rate}</p>
                    </div>
                    {can("fx.manage_rates") && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 text-[11px]"
                        onClick={() =>
                          updateState(
                            (s) => ({
                              ...s,
                              exchangeRates: s.exchangeRates.map((x) =>
                                x.id === r.id ? { ...x, rate: Number((x.rate * 1.005).toFixed(4)), updatedAt: new Date().toISOString() } : x,
                              ),
                            }),
                            `Adjusted ${r.base}/${r.quote} market rate +0.5%`,
                          )
                        }
                      >
                        +0.5%
                      </Button>
                    )}
                  </div>
                ))}
              </div>
              <div className="divide-y divide-border text-xs">
                {state.fxConversions.map((c) => (
                  <div key={c.id} className="py-2 flex justify-between">
                    <span>
                      <strong>{c.reference}</strong> · {formatMoney(c.sourceAmount, c.fromCurrency)} →{" "}
                      <strong>{formatMoney(c.convertedAmount, c.toCurrency)}</strong> @ {c.rateApplied}
                    </span>
                    <span className="text-muted-foreground">Fee: {formatMoney(c.feeAmount, c.fromCurrency)}</span>
                  </div>
                ))}
                {state.fxConversions.length === 0 && (
                  <p className="py-3 text-muted-foreground">No FX conversions executed in this session yet.</p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="atm" className="grid gap-6 lg:grid-cols-3 mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">ATM Terminal Simulator</CardTitle>
              <CardDescription>Test ATM withdrawal, balance inquiry & mini statement</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <pre className="rounded-md bg-ink text-emerald-400 p-3 font-mono text-xs whitespace-pre-wrap min-h-[96px]">
                {atmScreen}
              </pre>
              <div>
                <Label>ATM Terminal</Label>
                <select
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={simAtmId}
                  onChange={(e) => setSimAtmId(e.target.value)}
                >
                  {state.atms.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.terminalId} ({a.status})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label>Customer Account</Label>
                <select
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={simAcctId}
                  onChange={(e) => setSimAcctId(e.target.value)}
                >
                  {activeAccounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.accountNumber} ({a.currency})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label>Withdrawal Amount ($)</Label>
                <Input type="number" value={simAmt} onChange={(e) => setSimAmt(e.target.value)} />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <Button size="sm" onClick={handleAtmWithdraw}>Withdraw</Button>
                <Button size="sm" variant="outline" onClick={handleAtmBalance}>Balance</Button>
                <Button size="sm" variant="outline" onClick={handleAtmMini}>Mini Stmt</Button>
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base">ATM Fleet Monitoring & Replenishment</CardTitle>
                <CardDescription>Cash cassettes, operational status, and error logs</CardDescription>
              </div>
              {can("atm.manage") && (
                <form onSubmit={handleRegisterAtm} className="flex gap-2">
                  <Input
                    className="h-8 w-44 text-xs"
                    placeholder="New ATM location..."
                    value={newAtmLoc}
                    onChange={(e) => setNewAtmLoc(e.target.value)}
                  />
                  <Button type="submit" size="sm" className="h-8">
                    <Plus className="mr-1 h-3 w-3" /> Add ATM
                  </Button>
                </form>
              )}
            </CardHeader>
            <CardContent className="space-y-3">
              {state.atms.map((atm) => (
                <div key={atm.id} className="rounded-md border border-border p-3.5 space-y-2 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono font-bold">{atm.terminalId}</span>
                      <span className="ml-2 text-muted-foreground">{atm.location}</span>
                    </div>
                    <Badge variant={atm.status === "online" ? "default" : "destructive"}>{atm.status}</Badge>
                  </div>
                  <div className="flex flex-wrap justify-between text-xs text-muted-foreground">
                    <span>
                      Cash Available: <strong className="text-foreground">{formatMoney(atm.cashAvailable)}</strong> /{" "}
                      {formatMoney(atm.cashCapacity)}
                    </span>
                    <span>Last Replenished: {atm.lastReplenishedAt.slice(0, 10)}</span>
                  </div>
                  {atm.errorLogs[0] && (
                    <div className="rounded bg-destructive/10 p-2 text-xs text-destructive">
                      Latest Error [{atm.errorLogs[0].code}]: {atm.errorLogs[0].message}
                    </div>
                  )}
                  {can("atm.manage") && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs"
                        onClick={() =>
                          updateState(
                            (s) => ({
                              ...s,
                              atms: s.atms.map((x) =>
                                x.id === atm.id
                                  ? { ...x, cashAvailable: x.cashCapacity, status: "online", lastReplenishedAt: new Date().toISOString() }
                                  : x,
                              ),
                            }),
                            `Replenished ${atm.terminalId} to full capacity.`,
                          )
                        }
                      >
                        <Banknote className="mr-1 h-3 w-3" /> Replenish Cash
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 text-xs"
                        onClick={() =>
                          updateState(
                            (s) => ({
                              ...s,
                              atms: s.atms.map((x) =>
                                x.id === atm.id
                                  ? {
                                      ...x,
                                      status: "maintenance",
                                      errorLogs: [
                                        {
                                          id: `err-${Date.now()}`,
                                          code: "DISPENSER_JAM",
                                          message: "Manual diagnostic error logged by branch operations.",
                                          timestamp: new Date().toISOString(),
                                        },
                                        ...x.errorLogs,
                                      ],
                                    }
                                  : x,
                              ),
                            }),
                            `Logged diagnostic error on ${atm.terminalId}.`,
                          )
                        }
                      >
                        <AlertTriangle className="mr-1 h-3 w-3" /> Log Error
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
