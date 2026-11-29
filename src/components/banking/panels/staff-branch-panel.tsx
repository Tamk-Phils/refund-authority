import { useState } from "react";
import { Building2, Users, UserCog, ArrowRightLeft, CheckCircle2, Ban } from "lucide-react";
import { formatMoney, useBanking } from "@/lib/banking/store";
import { updateCustomerRecord } from "@/lib/banking/engine";
import { ROLE_DEFINITIONS } from "@/lib/banking/rbac";
import type { BankingRole, CustomerClassification, CustomerStatus } from "@/lib/banking/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function StaffBranchPanel() {
  const { state, run, updateState } = useBanking();

  // New Branch form
  const [brName, setBrName] = useState("");
  const [brCity, setBrCity] = useState("");
  const [brVault, setBrVault] = useState("500000");

  // Inter-branch cash transfer
  const [fromBr, setFromBr] = useState(state.branches[0]?.id ?? "");
  const [toBr, setToBr] = useState(state.branches[1]?.id ?? "");
  const [cashAmt, setCashAmt] = useState("50000");

  // New Employee form
  const [empName, setEmpName] = useState("");
  const [empEmail, setEmpEmail] = useState("");
  const [empRole, setEmpRole] = useState<BankingRole>("teller");
  const [empBranch, setEmpBranch] = useState(state.branches[0]?.id ?? "");

  const handleAddBranch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!brName || !brCity) return;
    updateState(
      (s) => ({
        ...s,
        branches: [
          ...s.branches,
          {
            id: `br-${Date.now()}`,
            branchCode: `BR-00${s.branches.length + 1}`,
            name: brName,
            address: "100 Commerce Ave",
            city: brCity,
            country: "US",
            phone: "+1 (302) 555-0199",
            email: `${brName.toLowerCase().replace(/\s+/g, "")}@summitbank.example`,
            managerName: "Unassigned",
            vaultCashBalance: Number(brVault) || 250000,
            status: "active",
            createdAt: new Date().toISOString(),
          },
        ],
      }),
      `Branch ${brName} registered.`,
    );
    setBrName("");
    setBrCity("");
  };

  const handleInterBranchTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (fromBr === toBr) return;
    const amt = Number(cashAmt);
    updateState((s) => {
      const src = s.branches.find((b) => b.id === fromBr);
      if (!src || src.vaultCashBalance < amt) return s;
      return {
        ...s,
        branches: s.branches.map((b) =>
          b.id === fromBr
            ? { ...b, vaultCashBalance: b.vaultCashBalance - amt }
            : b.id === toBr
              ? { ...b, vaultCashBalance: b.vaultCashBalance + amt }
              : b,
        ),
      };
    }, `Transferred ${formatMoney(amt)} vault cash between branches.`);
  };

  const handleAddEmployee = (e: React.FormEvent) => {
    e.preventDefault();
    if (!empName || !empEmail) return;
    const userId = `usr-emp-${Date.now()}`;
    updateState(
      (s) => ({
        ...s,
        users: [
          ...s.users,
          {
            id: userId,
            email: empEmail,
            passwordHash: "demo1234",
            fullName: empName,
            phone: "+1-302-555-0190",
            role: empRole,
            twoFactorEnabled: false,
            failedLoginAttempts: 0,
            passwordUpdatedAt: new Date().toISOString(),
            passwordExpiresAt: new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10),
            isActive: true,
            createdAt: new Date().toISOString(),
          },
        ],
        employees: [
          ...s.employees,
          {
            id: `emp-${Date.now()}`,
            userId,
            employeeNumber: `EMP-00${s.employees.length + 1}`,
            fullName: empName,
            email: empEmail,
            role: empRole,
            branchId: empBranch,
            department: "Banking Operations",
            title: ROLE_DEFINITIONS[empRole].label,
            status: "active",
            transactionsProcessed: 0,
            loansReviewed: 0,
            hiredAt: new Date().toISOString().slice(0, 10),
          },
        ],
      }),
      `Registered employee ${empName} as ${ROLE_DEFINITIONS[empRole].label}.`,
    );
    setEmpName("");
    setEmpEmail("");
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Customer Operations, Staff & Branch Management</h2>
        <p className="text-sm text-muted-foreground">
          Manage customer KYC verification, classification & status; register employees, assign roles/branches, track performance; manage physical branches & inter-branch vault cash.
        </p>
      </div>

      <Tabs defaultValue="customers">
        <TabsList>
          <TabsTrigger value="customers">
            <Users className="mr-2 h-4 w-4" /> Customers & KYC ({state.customers.length})
          </TabsTrigger>
          <TabsTrigger value="employees">
            <UserCog className="mr-2 h-4 w-4" /> Employees & Staff ({state.employees.length})
          </TabsTrigger>
          <TabsTrigger value="branches">
            <Building2 className="mr-2 h-4 w-4" /> Branches & Vaults ({state.branches.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="customers" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Customer Directory, KYC Verification & Status Control</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {state.customers.map((c) => (
                <div key={c.id} className="rounded-md border border-border p-3.5 flex flex-wrap items-center justify-between gap-3 text-sm">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold">{c.fullName}</span>
                      <span className="font-mono text-xs text-muted-foreground">{c.customerNumber}</span>
                      <Badge variant="outline" className="uppercase text-[10px]">{c.classification}</Badge>
                      <Badge variant={c.status === "active" ? "default" : "destructive"}>{c.status}</Badge>
                      <Badge variant={c.kycStatus === "verified" ? "default" : "secondary"}>KYC: {c.kycStatus}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {c.email} · {c.phone} · CDD Risk Score: {c.cddRiskScore}/100 ({c.cddRiskTier})
                      {c.kycDocumentType && ` · Doc: ${c.kycDocumentType} (${c.kycDocumentNumber})`}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {c.kycStatus !== "verified" && (
                      <Button
                        size="sm"
                        className="h-7 text-xs"
                        onClick={() => run((s) => updateCustomerRecord(s, c.id, { kycStatus: "verified" }, "KYC_VERIFIED"))}
                      >
                        <CheckCircle2 className="mr-1 h-3 w-3" /> Verify KYC
                      </Button>
                    )}
                    <select
                      className="h-7 rounded border border-input bg-background px-2 text-xs"
                      value={c.classification}
                      onChange={(e) =>
                        run((s) =>
                          updateCustomerRecord(s, c.id, { classification: e.target.value as CustomerClassification }),
                        )
                      }
                    >
                      <option value="individual">Individual</option>
                      <option value="business">Business</option>
                      <option value="organization">Organization</option>
                      <option value="vip">VIP</option>
                    </select>
                    <select
                      className="h-7 rounded border border-input bg-background px-2 text-xs"
                      value={c.status}
                      onChange={(e) =>
                        run((s) => updateCustomerRecord(s, c.id, { status: e.target.value as CustomerStatus }))
                      }
                    >
                      <option value="active">Active</option>
                      <option value="restricted">Restricted</option>
                      <option value="suspended">Suspended</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="employees" className="grid gap-6 lg:grid-cols-3 mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Register Bank Employee</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAddEmployee} className="space-y-3">
                <div>
                  <Label>Full Name</Label>
                  <Input value={empName} onChange={(e) => setEmpName(e.target.value)} required />
                </div>
                <div>
                  <Label>Corporate Email</Label>
                  <Input type="email" value={empEmail} onChange={(e) => setEmpEmail(e.target.value)} required />
                </div>
                <div>
                  <Label>Role Assignment</Label>
                  <select
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    value={empRole}
                    onChange={(e) => setEmpRole(e.target.value as BankingRole)}
                  >
                    {(Object.keys(ROLE_DEFINITIONS) as BankingRole[])
                      .filter((r) => r !== "customer")
                      .map((r) => (
                        <option key={r} value={r}>
                          {ROLE_DEFINITIONS[r].label}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <Label>Branch Assignment</Label>
                  <select
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    value={empBranch}
                    onChange={(e) => setEmpBranch(e.target.value)}
                  >
                    {state.branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
                <Button type="submit" className="w-full">Register Employee</Button>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">Staff Directory & Performance Metrics</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {state.employees.map((e) => {
                const branch = state.branches.find((b) => b.id === e.branchId);
                return (
                  <div key={e.id} className="rounded border border-border p-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{e.fullName}</span>
                        <span className="font-mono text-xs text-muted-foreground">{e.employeeNumber}</span>
                        <Badge variant="secondary">{ROLE_DEFINITIONS[e.role].label}</Badge>
                        <Badge variant={e.status === "active" ? "default" : "destructive"}>{e.status}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {branch?.name} · Tx Processed: {e.transactionsProcessed} · Loans Reviewed: {e.loansReviewed}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs"
                      onClick={() =>
                        updateState(
                          (s) => ({
                            ...s,
                            employees: s.employees.map((x) =>
                              x.id === e.id ? { ...x, status: x.status === "active" ? "suspended" : "active" } : x,
                            ),
                            users: s.users.map((u) => (u.id === e.userId ? { ...u, isActive: e.status !== "active" } : u)),
                          }),
                          `Toggled status for ${e.fullName}.`,
                        )
                      }
                    >
                      <Ban className="mr-1 h-3 w-3" /> {e.status === "active" ? "Suspend" : "Reinstate"}
                    </Button>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="branches" className="grid gap-6 lg:grid-cols-3 mt-4">
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Register Branch</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAddBranch} className="space-y-3">
                  <div>
                    <Label>Branch Name</Label>
                    <Input value={brName} onChange={(e) => setBrName(e.target.value)} placeholder="Midtown Corporate Branch" required />
                  </div>
                  <div>
                    <Label>City / State</Label>
                    <Input value={brCity} onChange={(e) => setBrCity(e.target.value)} placeholder="Boston, MA" required />
                  </div>
                  <div>
                    <Label>Initial Vault Cash ($)</Label>
                    <Input type="number" value={brVault} onChange={(e) => setBrVault(e.target.value)} />
                  </div>
                  <Button type="submit" className="w-full">Add Branch</Button>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <ArrowRightLeft className="h-4 w-4 text-primary" /> Inter-Branch Vault Transfer
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleInterBranchTransfer} className="space-y-3">
                  <div>
                    <Label>From Branch</Label>
                    <select className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm" value={fromBr} onChange={(e) => setFromBr(e.target.value)}>
                      {state.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <Label>To Branch</Label>
                    <select className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm" value={toBr} onChange={(e) => setToBr(e.target.value)}>
                      {state.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <Label>Cash Shipment Amount ($)</Label>
                    <Input type="number" min="1000" value={cashAmt} onChange={(e) => setCashAmt(e.target.value)} />
                  </div>
                  <Button type="submit" variant="secondary" className="w-full">Dispatch Cash Transfer</Button>
                </form>
              </CardContent>
            </Card>
          </div>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">Branch Network & Vault Cash Management</CardTitle>
              <CardDescription>Physical branches, assigned staff, customer bases, and vault liquidity</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {state.branches.map((b) => (
                <div key={b.id} className="rounded-md border border-border p-4 flex flex-wrap items-center justify-between gap-2 text-sm">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-primary">{b.branchCode}</span>
                      <span className="font-semibold">{b.name}</span>
                      <Badge>{b.status}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {b.address}, {b.city} · Manager: {b.managerName} · Staff:{" "}
                      {state.employees.filter((e) => e.branchId === b.id).length} · Customers:{" "}
                      {state.customers.filter((c) => c.branchId === b.id).length}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground">Vault Cash</p>
                    <p className="text-lg font-bold">{formatMoney(b.vaultCashBalance)}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
