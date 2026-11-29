import { useState } from "react";
import {
  Smartphone,
  Monitor,
  Download,
  UserCheck,
  MessageSquare,
  Plus,
  Send,
  Users,
  CheckCircle2,
  Trash2,
} from "lucide-react";
import { downloadCsv, formatMoney, useBanking } from "@/lib/banking/store";
import { updateCustomerRecord } from "@/lib/banking/engine";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function CustomerOverviewPanel({ onNavigate }: { onNavigate: (tab: string) => void }) {
  const { state, currentCustomer, updateState, run } = useBanking();
  const [mobilePreview, setMobilePreview] = useState(false);

  // Profile state
  const [phone, setPhone] = useState(currentCustomer?.phone ?? "");
  const [address, setAddress] = useState(currentCustomer?.address ?? "");
  const [lowThreshold, setLowThreshold] = useState(String(currentCustomer?.lowBalanceThreshold ?? 500));
  const [kycDocType, setKycDocType] = useState(currentCustomer?.kycDocumentType ?? "Passport");
  const [kycDocNum, setKycDocNum] = useState(currentCustomer?.kycDocumentNumber ?? "");

  // Beneficiary state
  const [benName, setBenName] = useState("");
  const [benBank, setBenBank] = useState("Summit Core Bank");
  const [benAcct, setBenAcct] = useState("");
  const [benSwift, setBenSwift] = useState("SUMMUS33");

  // Support chat state
  const [ticketSubject, setTicketSubject] = useState("");
  const [ticketMsg, setTicketMsg] = useState("");

  if (!currentCustomer) {
    return <p className="text-sm text-muted-foreground">No customer profile selected.</p>;
  }

  const myAccounts = state.accounts.filter(
    (a) => a.customerId === currentCustomer.id || a.jointHolderCustomerId === currentCustomer.id,
  );
  const myAccountIds = new Set(myAccounts.map((a) => a.id));
  const myTx = state.transactions.filter(
    (t) =>
      (t.sourceAccountId && myAccountIds.has(t.sourceAccountId)) ||
      (t.destinationAccountId && myAccountIds.has(t.destinationAccountId)),
  );
  const myBeneficiaries = state.beneficiaries.filter((b) => b.customerId === currentCustomer.id);
  const myTickets = state.supportTickets.filter((t) => t.customerId === currentCustomer.id);

  const handleDownloadStatement = (acctId: string) => {
    const acct = myAccounts.find((a) => a.id === acctId);
    if (!acct) return;
    const rows = state.transactions
      .filter((t) => t.sourceAccountId === acct.id || t.destinationAccountId === acct.id)
      .map((t) => [
        t.createdAt.slice(0, 10),
        t.reference,
        t.type,
        t.description,
        t.destinationAccountId === acct.id ? t.amount : -t.amount,
        t.fee,
        t.status,
      ]);
    downloadCsv(
      `statement-${acct.accountNumber}.csv`,
      ["Date", "Reference", "Type", "Description", "Amount", "Fee", "Status"],
      rows,
    );
    updateState(
      (s) => ({
        ...s,
        statements: [
          {
            id: `stmt-${Date.now()}`,
            accountId: acct.id,
            periodStart: new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10),
            periodEnd: new Date().toISOString().slice(0, 10),
            openingBalance: 0,
            closingBalance: acct.currentBalance,
            totalCredits: rows.filter((r) => Number(r[4]) > 0).reduce((a, b) => a + Number(b[4]), 0),
            totalDebits: rows.filter((r) => Number(r[4]) < 0).reduce((a, b) => a + Math.abs(Number(b[4])), 0),
            generatedAt: new Date().toISOString(),
          },
          ...s.statements,
        ],
      }),
      `Downloaded full statement for ${acct.accountNumber}`,
    );
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    run((s) =>
      updateCustomerRecord(s, currentCustomer.id, {
        phone,
        address,
        lowBalanceThreshold: Number(lowThreshold) || 500,
      }),
    );
  };

  const handleSubmitKyc = (e: React.FormEvent) => {
    e.preventDefault();
    run((s) =>
      updateCustomerRecord(
        s,
        currentCustomer.id,
        {
          kycDocumentType: kycDocType,
          kycDocumentNumber: kycDocNum,
          kycStatus: "pending",
        },
        "KYC_SUBMITTED",
      ),
    );
  };

  const handleAddBeneficiary = (e: React.FormEvent) => {
    e.preventDefault();
    if (!benName || !benAcct) return;
    updateState(
      (s) => ({
        ...s,
        beneficiaries: [
          {
            id: `ben-${Date.now()}`,
            customerId: currentCustomer.id,
            name: benName,
            bankName: benBank,
            accountNumber: benAcct,
            routingOrSwift: benSwift,
            country: "US",
            channel: benBank.toLowerCase().includes("summit") ? "internal" : "interbank",
            createdAt: new Date().toISOString(),
          },
          ...s.beneficiaries,
        ],
      }),
      `Added beneficiary ${benName}`,
    );
    setBenName("");
    setBenAcct("");
  };

  const handleCreateTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketSubject || !ticketMsg) return;
    updateState(
      (s) => ({
        ...s,
        supportTickets: [
          {
            id: `tkt-${Date.now()}`,
            ticketNumber: `SUP-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
            customerId: currentCustomer.id,
            subject: ticketSubject,
            category: "general",
            status: "open",
            messages: [
              {
                sender: currentCustomer.fullName,
                role: "customer",
                body: ticketMsg,
                timestamp: new Date().toISOString(),
              },
            ],
            createdAt: new Date().toISOString(),
          },
          ...s.supportTickets,
        ],
      }),
      "Support ticket created.",
    );
    setTicketSubject("");
    setTicketMsg("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Customer Digital Banking</h2>
          <p className="text-sm text-muted-foreground">
            {currentCustomer.fullName} ({currentCustomer.customerNumber}) ·{" "}
            <span className="capitalize">{currentCustomer.classification}</span> · KYC:{" "}
            <Badge variant={currentCustomer.kycStatus === "verified" ? "default" : "secondary"}>
              {currentCustomer.kycStatus}
            </Badge>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={mobilePreview ? "default" : "outline"}
            size="sm"
            onClick={() => setMobilePreview((v) => !v)}
          >
            {mobilePreview ? <Monitor className="mr-2 h-4 w-4" /> : <Smartphone className="mr-2 h-4 w-4" />}
            {mobilePreview ? "Web Banking View" : "Mobile Banking Mode"}
          </Button>
          <Button size="sm" onClick={() => onNavigate("transfers")}>
            <Send className="mr-2 h-4 w-4" /> Online Transfer
          </Button>
        </div>
      </div>

      <div className={mobilePreview ? "mx-auto max-w-sm rounded-3xl border-4 border-ink p-4 bg-background shadow-xl space-y-4" : "space-y-6"}>
        {mobilePreview && (
          <div className="text-center border-b border-border pb-2">
            <p className="eyebrow">Summit Mobile Banking</p>
            <p className="text-xs text-muted-foreground">iOS / Android Self-Service App</p>
          </div>
        )}

        {/* Balance Inquiry Cards */}
        <div className={mobilePreview ? "space-y-3" : "grid gap-4 md:grid-cols-3"}>
          {myAccounts.map((acct) => (
            <Card key={acct.id}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardDescription className="uppercase tracking-wider text-xs font-semibold">
                    {acct.accountType.replace("_", " ")} · {acct.currency}
                  </CardDescription>
                  <Badge variant={acct.status === "active" ? "default" : "destructive"}>{acct.status}</Badge>
                </div>
                <CardTitle className="text-2xl font-bold">
                  {formatMoney(acct.availableBalance, acct.currency)}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs text-muted-foreground">
                <div className="flex justify-between">
                  <span>Account #</span>
                  <span className="font-mono font-semibold text-foreground">{acct.accountNumber}</span>
                </div>
                {acct.jointHolderName && (
                  <div className="flex justify-between">
                    <span>Joint Holder</span>
                    <span className="text-foreground">{acct.jointHolderName}</span>
                  </div>
                )}
                <div className="flex gap-2 pt-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1 h-7 text-xs"
                    onClick={() => handleDownloadStatement(acct.id)}
                  >
                    <Download className="mr-1 h-3 w-3" /> Statement CSV
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="h-7 text-xs"
                    onClick={() => onNavigate("deposits")}
                  >
                    Deposit
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Mini Statement + Self-Service Tabs */}
        <Tabs defaultValue="mini">
          <TabsList className="flex flex-wrap h-auto">
            <TabsTrigger value="mini">Mini Statement</TabsTrigger>
            <TabsTrigger value="beneficiaries">Beneficiaries ({myBeneficiaries.length})</TabsTrigger>
            <TabsTrigger value="profile">Profile & KYC</TabsTrigger>
            <TabsTrigger value="support">Chat Support ({myTickets.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="mini">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-base">Recent Mini Statement</CardTitle>
                  <CardDescription>Last 8 posted transactions across your accounts</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => onNavigate("accounts")}>
                  <Plus className="mr-1 h-3.5 w-3.5" /> Open Online Account
                </Button>
              </CardHeader>
              <CardContent>
                <div className="divide-y divide-border">
                  {myTx.slice(0, 8).map((tx) => {
                    const isCredit = tx.destinationAccountId && myAccountIds.has(tx.destinationAccountId);
                    return (
                      <div key={tx.id} className="flex items-center justify-between py-2.5 text-sm">
                        <div>
                          <p className="font-medium text-foreground">{tx.description}</p>
                          <p className="text-xs text-muted-foreground">
                            {tx.reference} · {tx.createdAt.slice(0, 10)} · {tx.channel}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className={`font-semibold ${isCredit ? "text-emerald-600" : "text-foreground"}`}>
                            {isCredit ? "+" : "-"}
                            {formatMoney(tx.amount, tx.currency)}
                          </p>
                          <Badge variant="outline" className="text-[10px]">
                            {tx.status}
                          </Badge>
                        </div>
                      </div>
                    );
                  })}
                  {myTx.length === 0 && (
                    <p className="py-6 text-center text-sm text-muted-foreground">No transactions yet.</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="beneficiaries">
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Users className="h-4 w-4 text-primary" /> Saved Beneficiaries
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {myBeneficiaries.map((b) => (
                    <div key={b.id} className="flex items-center justify-between rounded border border-border p-2.5 text-sm">
                      <div>
                        <p className="font-semibold">{b.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {b.bankName} · {b.accountNumber} ({b.routingOrSwift})
                        </p>
                      </div>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() =>
                          updateState(
                            (s) => ({ ...s, beneficiaries: s.beneficiaries.filter((x) => x.id !== b.id) }),
                            `Removed ${b.name}`,
                          )
                        }
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  ))}
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Add New Beneficiary</CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleAddBeneficiary} className="space-y-3">
                    <div>
                      <Label>Recipient Name</Label>
                      <Input value={benName} onChange={(e) => setBenName(e.target.value)} required />
                    </div>
                    <div>
                      <Label>Bank Name</Label>
                      <Input value={benBank} onChange={(e) => setBenBank(e.target.value)} required />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <Label>Account Number / IBAN</Label>
                        <Input value={benAcct} onChange={(e) => setBenAcct(e.target.value)} required />
                      </div>
                      <div>
                        <Label>Routing / SWIFT</Label>
                        <Input value={benSwift} onChange={(e) => setBenSwift(e.target.value)} />
                      </div>
                    </div>
                    <Button type="submit" className="w-full">Save Beneficiary</Button>
                  </form>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="profile">
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Profile & Alert Settings</CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSaveProfile} className="space-y-3">
                    <div>
                      <Label>Phone</Label>
                      <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
                    </div>
                    <div>
                      <Label>Address</Label>
                      <Input value={address} onChange={(e) => setAddress(e.target.value)} />
                    </div>
                    <div>
                      <Label>Low Balance Alert Threshold ($)</Label>
                      <Input type="number" value={lowThreshold} onChange={(e) => setLowThreshold(e.target.value)} />
                    </div>
                    <Button type="submit">Update Profile</Button>
                  </form>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <UserCheck className="h-4 w-4 text-primary" /> KYC Identity Verification
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmitKyc} className="space-y-3">
                    <div className="flex items-center gap-2 text-sm">
                      <span>Current Status:</span>
                      <Badge variant={currentCustomer.kycStatus === "verified" ? "default" : "secondary"}>
                        {currentCustomer.kycStatus === "verified" && <CheckCircle2 className="mr-1 h-3 w-3" />}
                        {currentCustomer.kycStatus}
                      </Badge>
                    </div>
                    <div>
                      <Label>ID Document Type</Label>
                      <select
                        className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                        value={kycDocType}
                        onChange={(e) => setKycDocType(e.target.value)}
                      >
                        <option>Passport</option>
                        <option>National ID</option>
                        <option>Driver License</option>
                        <option>Certificate of Incorporation</option>
                      </select>
                    </div>
                    <div>
                      <Label>Document Number</Label>
                      <Input value={kycDocNum} onChange={(e) => setKycDocNum(e.target.value)} placeholder="US-P8841209" required />
                    </div>
                    <Button type="submit" variant="outline">Submit KYC Documents</Button>
                  </form>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="support">
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-primary" /> Active Support Tickets
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {myTickets.map((t) => (
                    <div key={t.id} className="rounded border border-border p-3 space-y-2 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold">{t.subject}</span>
                        <Badge variant="outline">{t.status}</Badge>
                      </div>
                      {t.messages.map((m, idx) => (
                        <div key={idx} className="rounded bg-surface p-2 text-xs">
                          <span className="font-semibold">{m.sender}: </span>
                          {m.body}
                        </div>
                      ))}
                    </div>
                  ))}
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Open Chat Support Ticket</CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleCreateTicket} className="space-y-3">
                    <div>
                      <Label>Subject</Label>
                      <Input value={ticketSubject} onChange={(e) => setTicketSubject(e.target.value)} required />
                    </div>
                    <div>
                      <Label>Message</Label>
                      <Input value={ticketMsg} onChange={(e) => setTicketMsg(e.target.value)} required />
                    </div>
                    <Button type="submit">Send to Support Desk</Button>
                  </form>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
