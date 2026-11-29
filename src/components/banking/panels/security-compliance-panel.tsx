import { useState } from "react";
import { ShieldAlert, FileWarning, Lock, Laptop, History } from "lucide-react";
import { downloadCsv, formatMoney, useBanking } from "@/lib/banking/store";
import { maskSensitive, simpleChecksumHash } from "@/lib/banking/engine";
import { ALL_PERMISSIONS, ROLE_DEFINITIONS } from "@/lib/banking/rbac";
import type { BankingRole } from "@/lib/banking/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function SecurityCompliancePanel() {
  const { state, updateState } = useBanking();
  const [maskPii, setMaskPii] = useState(true);

  const escalateToStr = (alertId: string) => {
    const alert = state.fraudAlerts.find((a) => a.id === alertId);
    if (!alert) return;
    const tx = state.transactions.find((t) => t.id === alert.transactionId);
    updateState(
      (s) => ({
        ...s,
        fraudAlerts: s.fraudAlerts.map((a) => (a.id === alertId ? { ...a, status: "escalated_str" } : a)),
        strReports: [
          {
            id: `str-${Date.now()}`,
            reportNumber: `STR-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 8999)}`,
            fraudAlertId: alert.id,
            customerId: alert.customerId ?? s.customers[0]?.id ?? "",
            summary: `Escalated from ${alert.category.toUpperCase()} alert: ${alert.ruleTriggered}`,
            amountInvolved: tx?.amount ?? 0,
            status: "draft",
            filedBy: s.users.find((u) => u.id === s.currentUserId)?.fullName ?? "Compliance Officer",
            createdAt: new Date().toISOString(),
          },
          ...s.strReports,
        ],
      }),
      "Alert escalated to Suspicious Transaction Report (STR/SAR).",
    );
  };

  const exportRegulatoryReport = () => {
    downloadCsv(
      "regulatory-compliance-report.csv",
      ["Report #", "Customer ID", "Amount", "Status", "Filed By", "Summary"],
      state.strReports.map((r) => [r.reportNumber, r.customerId, r.amountInvolved, r.status, r.filedBy, r.summary]),
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Security, Fraud Detection & Regulatory Compliance</h2>
          <p className="text-sm text-muted-foreground">
            Real-time AML & fraud monitoring, STR/SAR regulatory reporting, CDD risk scoring, PII data protection, RBAC matrix, active sessions/devices, and immutable audit trail.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setMaskPii((v) => !v)}>
            <Lock className="mr-1.5 h-3.5 w-3.5" /> {maskPii ? "PII Masking: ON" : "PII Masking: OFF"}
          </Button>
          <Button size="sm" onClick={exportRegulatoryReport}>
            Export Regulatory STR CSV
          </Button>
        </div>
      </div>

      <Tabs defaultValue="fraud">
        <TabsList className="flex flex-wrap h-auto">
          <TabsTrigger value="fraud">
            <ShieldAlert className="mr-1.5 h-3.5 w-3.5" /> Fraud & AML Alerts ({state.fraudAlerts.length})
          </TabsTrigger>
          <TabsTrigger value="str">
            <FileWarning className="mr-1.5 h-3.5 w-3.5" /> STR / Compliance ({state.strReports.length})
          </TabsTrigger>
          <TabsTrigger value="rbac">RBAC Permission Matrix</TabsTrigger>
          <TabsTrigger value="sessions">
            <Laptop className="mr-1.5 h-3.5 w-3.5" /> Sessions & Devices
          </TabsTrigger>
          <TabsTrigger value="audit">
            <History className="mr-1.5 h-3.5 w-3.5" /> Audit Trail ({state.auditLogs.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="fraud" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Fraud & Anti-Money Laundering (AML) Monitoring Queue</CardTitle>
              <CardDescription>
                Automatic rules trigger on transactions &ge; {formatMoney(state.config.limits.amlSingleTxThreshold)} (AML) or &ge; {formatMoney(state.config.limits.fraudHighAmountThreshold)} (High-Value Fraud)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {state.fraudAlerts.map((a) => (
                <div key={a.id} className="rounded-md border border-border p-3.5 flex flex-wrap items-center justify-between gap-3 text-sm">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant={a.severity === "critical" || a.severity === "high" ? "destructive" : "secondary"}>
                        {a.severity.toUpperCase()} · {a.category.toUpperCase()}
                      </Badge>
                      <span className="font-semibold">{a.ruleTriggered}</span>
                      <Badge variant="outline">{a.status}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Tx Ref: {a.transactionRef ?? "N/A"} · {a.createdAt.slice(0, 16).replace("T", " ")}
                      {a.notes && ` · ${a.notes}`}
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    {a.status !== "resolved_legit" && a.status !== "escalated_str" && (
                      <>
                        <Button size="sm" variant="destructive" className="h-7 text-xs" onClick={() => escalateToStr(a.id)}>
                          Escalate to STR
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs"
                          onClick={() =>
                            updateState(
                              (s) => ({
                                ...s,
                                fraudAlerts: s.fraudAlerts.map((x) =>
                                  x.id === a.id ? { ...x, status: "resolved_legit", resolvedAt: new Date().toISOString() } : x,
                                ),
                              }),
                              "Alert marked legitimate.",
                            )
                          }
                        >
                          Mark Legitimate
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="str" className="grid gap-4 md:grid-cols-2 mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Suspicious Transaction Reports (STR / SAR)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {state.strReports.map((r) => (
                <div key={r.id} className="rounded border border-border p-3 text-sm space-y-1.5">
                  <div className="flex justify-between">
                    <span className="font-mono font-bold">{r.reportNumber}</span>
                    <Badge variant={r.status === "filed_with_fiu" ? "default" : "secondary"}>{r.status}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{r.summary}</p>
                  <div className="flex items-center justify-between pt-1 text-xs">
                    <span>Amount: <strong>{formatMoney(r.amountInvolved)}</strong></span>
                    {r.status === "draft" && (
                      <Button
                        size="sm"
                        className="h-7 text-xs"
                        onClick={() =>
                          updateState(
                            (s) => ({
                              ...s,
                              strReports: s.strReports.map((x) =>
                                x.id === r.id ? { ...x, status: "filed_with_fiu", filedAt: new Date().toISOString() } : x,
                              ),
                            }),
                            `Filed ${r.reportNumber} with Financial Intelligence Unit (FIU).`,
                          )
                        }
                      >
                        File with Regulator (FIU)
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Data Protection & Encryption Inspector</CardTitle>
              <CardDescription>PII masking and cryptographic hash verification for stored customer identifiers</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-xs font-mono">
              {state.customers.map((c) => (
                <div key={c.id} className="rounded border border-border p-2.5 space-y-1">
                  <div className="flex justify-between">
                    <span className="font-sans font-semibold">{c.fullName}</span>
                    <Badge variant="outline">CDD Risk: {c.cddRiskScore}</Badge>
                  </div>
                  <p className="text-muted-foreground">
                    Doc: {maskPii ? maskSensitive(c.kycDocumentNumber ?? "N/A") : c.kycDocumentNumber ?? "N/A"}
                  </p>
                  <p className="text-muted-foreground truncate">
                    Hash: {simpleChecksumHash(`${c.customerNumber}:${c.kycDocumentNumber ?? ""}`)}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="rbac" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Role-Based Access Control (RBAC) Matrix</CardTitle>
              <CardDescription>All 8 banking system roles and their live permission assignments</CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border text-left">
                    <th className="pb-2 pr-3">Permission</th>
                    {(Object.keys(ROLE_DEFINITIONS) as BankingRole[]).map((role) => (
                      <th key={role} className="pb-2 px-2 text-center font-semibold">
                        {ROLE_DEFINITIONS[role].label.split(" ")[0]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {ALL_PERMISSIONS.slice(0, 18).map((perm) => (
                    <tr key={perm}>
                      <td className="py-1.5 pr-3 font-mono">{perm}</td>
                      {(Object.keys(ROLE_DEFINITIONS) as BankingRole[]).map((role) => {
                        const enabled = (state.rolePermissions[role] ?? []).includes(perm);
                        return (
                          <td key={role} className="py-1.5 px-2 text-center">
                            <span className={enabled ? "text-emerald-600 font-bold" : "text-muted-foreground/30"}>
                              {enabled ? "✓" : "—"}
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sessions" className="grid gap-4 md:grid-cols-2 mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Active Sessions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {state.sessions.map((s) => (
                <div key={s.id} className="rounded border border-border p-2.5 flex items-center justify-between">
                  <div>
                    <p className="font-semibold">{s.deviceName}</p>
                    <p className="text-muted-foreground">{s.ipAddress} · {s.location} · {s.startedAt.slice(0, 16).replace("T", " ")}</p>
                  </div>
                  <Badge variant={s.active ? "default" : "secondary"}>{s.active ? "Active" : "Ended"}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Registered Devices</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {state.devices.map((d) => (
                <div key={d.id} className="rounded border border-border p-2.5 flex items-center justify-between">
                  <div>
                    <p className="font-semibold">{d.name}</p>
                    <p className="text-muted-foreground">{d.os} · {d.browser}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs"
                    onClick={() =>
                      updateState(
                        (st) => ({
                          ...st,
                          devices: st.devices.map((x) => (x.id === d.id ? { ...x, trusted: !x.trusted } : x)),
                        }),
                        `Updated trust for ${d.name}`,
                      )
                    }
                  >
                    {d.trusted ? "Trusted" : "Untrusted"}
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="audit" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Immutable System Audit Trail</CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-border text-xs font-mono">
              {state.auditLogs.slice(0, 40).map((log) => (
                <div key={log.id} className="py-2 flex flex-wrap justify-between gap-2">
                  <div>
                    <Badge variant="outline" className="mr-2 text-[10px]">{log.action}</Badge>
                    <span className="font-sans font-medium">{log.details}</span>
                  </div>
                  <span className="text-muted-foreground">
                    {log.actorName} ({log.actorRole}) · {log.createdAt.slice(0, 16).replace("T", " ")}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
