import { useMemo, useRef, useState } from "react";
import { BarChart3, Download, Upload, Settings, RotateCcw } from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { downloadCsv, formatMoney, useBanking } from "@/lib/banking/store";
import { computeFinancialReports } from "@/lib/banking/engine";
import type { BankingState } from "@/lib/banking/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function ReportsAdminPanel() {
  const { state, updateState, resetDemo } = useBanking();
  const reports = useMemo(() => computeFinancialReports(state), [state]);
  const fileRef = useRef<HTMLInputElement>(null);

  const [wireFee, setWireFee] = useState(String(state.config.fees.internationalWireFee));
  const [interbankFee, setInterbankFee] = useState(String(state.config.fees.interbankTransferFee));
  const [savingsApy, setSavingsApy] = useState(String(state.config.interestRates.savingsApy));
  const [loanApr, setLoanApr] = useState(String(state.config.interestRates.personalLoanApr));
  const [amlLimit, setAmlLimit] = useState(String(state.config.limits.amlSingleTxThreshold));

  const chartData = [
    { name: "Deposits", value: reports.totalDeposits },
    { name: "Withdrawals", value: reports.totalWithdrawals },
    { name: "Transfers", value: reports.totalTransfers },
    { name: "Loan Book", value: reports.totalLoanPortfolio },
  ];

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    updateState(
      (s) => ({
        ...s,
        config: {
          ...s.config,
          fees: {
            ...s.config.fees,
            internationalWireFee: Number(wireFee) || 25,
            interbankTransferFee: Number(interbankFee) || 5,
          },
          interestRates: {
            ...s.config.interestRates,
            savingsApy: Number(savingsApy) || 4.25,
            personalLoanApr: Number(loanApr) || 8.5,
          },
          limits: {
            ...s.config.limits,
            amlSingleTxThreshold: Number(amlLimit) || 10000,
          },
        },
      }),
      "System fees, interest rates, and compliance thresholds updated.",
    );
  };

  const handleBackup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `summit-banking-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRestore = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as BankingState;
        if (parsed && parsed.version === 1 && Array.isArray(parsed.accounts)) {
          updateState(() => parsed, "System restored from JSON backup.");
        }
      } catch {
        // ignore invalid json
      }
    };
    reader.readAsText(file);
  };

  const exportFinancialPack = () => {
    downloadCsv(
      "financial-reports-pack.csv",
      ["Metric", "Value"],
      [
        ["Total Deposits", reports.totalDeposits],
        ["Total Withdrawals", reports.totalWithdrawals],
        ["Total Transfers", reports.totalTransfers],
        ["Net Cash Flow", reports.netCashFlow],
        ["Active Loan Portfolio", reports.totalLoanPortfolio],
        ["Fee Revenue", reports.feeRevenue],
        ["Loan Interest Revenue", reports.loanInterestRevenue],
        ["Total Revenue", reports.totalRevenue],
        ["Total Expenses (Ops + Interest)", reports.totalExpenses],
        ["Net Profit / Loss", reports.netProfit],
        ["Total Customers", reports.totalCustomers],
        ["Verified KYC Customers", reports.verifiedKycCount],
      ],
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Financial Reporting, Analytics & System Administration</h2>
          <p className="text-sm text-muted-foreground">
            P&amp;L, Cash Flow, Deposit/Withdrawal/Loan/Branch/Customer/Audit reports, fee &amp; interest rate configuration, and full JSON system backup &amp; restoration.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={exportFinancialPack}>
          <Download className="mr-2 h-4 w-4" /> Export Financial Pack CSV
        </Button>
      </div>

      <Tabs defaultValue="reports">
        <TabsList>
          <TabsTrigger value="reports">
            <BarChart3 className="mr-2 h-4 w-4" /> Financial Reports & Analytics
          </TabsTrigger>
          <TabsTrigger value="admin">
            <Settings className="mr-2 h-4 w-4" /> System Config, Backup & Restore
          </TabsTrigger>
        </TabsList>

        <TabsContent value="reports" className="space-y-6 mt-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Total Deposits / Cash Inflow</CardDescription>
                <CardTitle className="text-2xl">{formatMoney(reports.totalDeposits)}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                Net Cash Flow: {formatMoney(reports.netCashFlow)}
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Active Loan Portfolio</CardDescription>
                <CardTitle className="text-2xl">{formatMoney(reports.totalLoanPortfolio)}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                Loan Interest Earned: {formatMoney(reports.loanInterestRevenue)}
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Revenue vs Expenses</CardDescription>
                <CardTitle className="text-2xl">{formatMoney(reports.totalRevenue)}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                Expenses: {formatMoney(reports.totalExpenses)} · P&amp;L: {formatMoney(reports.netProfit)}
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Customer Base & KYC</CardDescription>
                <CardTitle className="text-2xl">{reports.totalCustomers} Customers</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                Verified KYC: {reports.verifiedKycCount} / {reports.totalCustomers}
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Banking Volume Overview</CardTitle>
              </CardHeader>
              <CardContent className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="name" fontSize={12} />
                    <YAxis fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="value" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Branch Performance Report</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {reports.branchPerformance.map((b) => (
                  <div key={b.branchCode} className="rounded border border-border p-3 flex items-center justify-between">
                    <div>
                      <p className="font-semibold">{b.branchCode} — {b.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {b.customers} customers · {b.accounts} accounts · {b.txCount} tx
                      </p>
                    </div>
                    <div className="text-right text-xs">
                      <p className="font-bold text-sm">{formatMoney(b.depositsVolume)}</p>
                      <p className="text-muted-foreground">Vault: {formatMoney(b.vaultCash)}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="admin" className="grid gap-6 lg:grid-cols-2 mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Fee, Interest Rate & Compliance Configuration</CardTitle>
              <CardDescription>Changes apply immediately across all banking modules</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveConfig} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Interbank Transfer Fee ($)</Label>
                    <Input type="number" step="0.5" value={interbankFee} onChange={(e) => setInterbankFee(e.target.value)} />
                  </div>
                  <div>
                    <Label>International Wire Fee ($)</Label>
                    <Input type="number" step="1" value={wireFee} onChange={(e) => setWireFee(e.target.value)} />
                  </div>
                  <div>
                    <Label>Savings APY (%)</Label>
                    <Input type="number" step="0.05" value={savingsApy} onChange={(e) => setSavingsApy(e.target.value)} />
                  </div>
                  <div>
                    <Label>Personal Loan APR (%)</Label>
                    <Input type="number" step="0.1" value={loanApr} onChange={(e) => setLoanApr(e.target.value)} />
                  </div>
                </div>
                <div>
                  <Label>AML Single Transaction Alert Threshold ($)</Label>
                  <Input type="number" step="500" value={amlLimit} onChange={(e) => setAmlLimit(e.target.value)} />
                </div>
                <Button type="submit" className="w-full">Save System Configuration</Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">System Backup, Restoration & Reset</CardTitle>
              <CardDescription>Export full banking database snapshot or restore from a valid backup JSON</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button variant="outline" className="w-full justify-start" onClick={handleBackup}>
                <Download className="mr-2 h-4 w-4" /> Download Full System Backup (.json)
              </Button>
              <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={handleRestore} />
              <Button variant="outline" className="w-full justify-start" onClick={() => fileRef.current?.click()}>
                <Upload className="mr-2 h-4 w-4" /> Restore System from Backup (.json)
              </Button>
              <Button variant="destructive" className="w-full justify-start" onClick={resetDemo}>
                <RotateCcw className="mr-2 h-4 w-4" /> Reset Demo Platform to Initial Seed State
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
