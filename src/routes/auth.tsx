import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ShieldCheck, KeyRound, UserPlus, Lock, Smartphone, LogIn, ChevronDown, ChevronUp } from "lucide-react";
import { PageShell } from "@/components/page-shell";
import { useBanking } from "@/lib/banking/store";
import { loginUser, registerCustomer, verify2faOtp } from "@/lib/banking/engine";
import { ROLE_DEFINITIONS } from "@/lib/banking/rbac";
import type { AccountTypeCode, CustomerClassification } from "@/lib/banking/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { mode?: "login" | "register" } =>
    search["mode"] === "register" ? { mode: "register" } : {},
  component: AuthPage,
  head: () => ({
    meta: [{ title: "Sign In or Open an Account — Summit Bank" }],
  }),
});

function AuthPage() {
  const { mode = "login" } = Route.useSearch();
  const navigate = useNavigate();
  const { state, currentUser, run, switchUser } = useBanking();

  const [tab, setTab] = useState<string>(mode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [lastDemoOtp, setLastDemoOtp] = useState<string | null>(null);
  const [showDemo, setShowDemo] = useState(false);

  // Registration state
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regAddress, setRegAddress] = useState("");
  const [regClassification, setRegClassification] = useState<CustomerClassification>("individual");
  const [regAccountType, setRegAccountType] = useState<AccountTypeCode>("current");

  useEffect(() => {
    setTab(mode);
  }, [mode]);

  useEffect(() => {
    if (currentUser) {
      navigate({ to: "/banking" });
    }
  }, [currentUser, navigate]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const res = run((s) => loginUser(s, email, password));
    if (res.data?.requires2fa && res.data.otpCode) {
      setLastDemoOtp(res.data.otpCode);
      setOtp(res.data.otpCode);
    } else if (res.ok) {
      navigate({ to: "/banking" });
    }
  };

  const handleVerify2fa = (e: React.FormEvent) => {
    e.preventDefault();
    const res = run((s) => verify2faOtp(s, otp));
    if (res.ok) navigate({ to: "/banking" });
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regName || !regEmail || !regPassword) return;
    const res = run((s) =>
      registerCustomer(s, {
        fullName: regName,
        email: regEmail,
        password: regPassword,
        phone: regPhone || "+1-302-555-0100",
        address: regAddress || "Wilmington, DE",
        country: "US",
        dateOfBirth: "1992-06-15",
        classification: regClassification,
        branchId: state.branches[0]?.id ?? "br-hq",
        initialAccountType: regAccountType,
      }),
    );
    if (res.ok && res.data) {
      switchUser(res.data.userId);
      navigate({ to: "/banking" });
    }
  };

  return (
    <PageShell>
      <div className="bg-[#1B2746] py-12 md:py-16 px-4">
        <div className="container-page max-w-xl">
          <Card className="border-white/10 rounded-2xl shadow-2xl">
            <CardHeader>
              <div className="flex items-center gap-2 text-primary mb-1">
                <ShieldCheck className="h-5 w-5" />
                <span className="eyebrow">Summit Online Banking</span>
              </div>
              <CardTitle className="text-2xl">
                {tab === "register" ? "Open a New Bank Account" : "Sign In to Online Banking"}
              </CardTitle>
              <CardDescription>
                {tab === "register"
                  ? "Create your customer profile and receive an active bank account number immediately."
                  : "Access your accounts, transfers, cards, loans, and statements securely."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {state.pending2fa ? (
                <form onSubmit={handleVerify2fa} className="space-y-4">
                  <div className="rounded-md border border-primary/30 bg-accent/50 p-4 text-sm">
                    <div className="flex items-center gap-2 font-semibold text-foreground">
                      <Smartphone className="h-4 w-4 text-primary" />
                      Two-Factor Authentication Required
                    </div>
                    <p className="mt-1 text-muted-foreground">
                      Enter the 6-digit OTP sent to your registered phone.
                      {lastDemoOtp && (
                        <span className="ml-1 font-mono font-bold text-primary">OTP: {lastDemoOtp}</span>
                      )}
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="otp">6-Digit Code</Label>
                    <Input id="otp" value={otp} onChange={(e) => setOtp(e.target.value)} maxLength={6} required />
                  </div>
                  <div className="flex gap-2">
                    <Button type="submit" className="flex-1">
                      <KeyRound className="mr-2 h-4 w-4" /> Verify &amp; Enter Banking
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => run((s) => ({ ok: true, message: "Cancelled 2FA.", state: { ...s, pending2fa: null } }))}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              ) : (
                <Tabs value={tab} onValueChange={setTab}>
                  <TabsList className="grid w-full grid-cols-2 mb-4">
                    <TabsTrigger value="login">
                      <LogIn className="mr-2 h-4 w-4" /> Sign In
                    </TabsTrigger>
                    <TabsTrigger value="register">
                      <UserPlus className="mr-2 h-4 w-4" /> Open Account
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="login">
                    <form onSubmit={handleLogin} className="space-y-4">
                      <div className="space-y-1.5">
                        <Label htmlFor="login-email">Email Address</Label>
                        <Input
                          id="login-email"
                          type="email"
                          placeholder="you@example.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          required
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="login-pass">Password</Label>
                        <Input
                          id="login-pass"
                          type="password"
                          placeholder="Enter your password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          required
                        />
                      </div>
                      <Button type="submit" className="w-full">
                        <Lock className="mr-2 h-4 w-4" /> Sign In
                      </Button>
                    </form>
                  </TabsContent>

                  <TabsContent value="register">
                    <form onSubmit={handleRegister} className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1 sm:col-span-2">
                        <Label>Full Name / Business Name</Label>
                        <Input value={regName} onChange={(e) => setRegName(e.target.value)} placeholder="Jane Doe" required />
                      </div>
                      <div className="space-y-1">
                        <Label>Email</Label>
                        <Input type="email" value={regEmail} onChange={(e) => setRegEmail(e.target.value)} placeholder="jane@example.com" required />
                      </div>
                      <div className="space-y-1">
                        <Label>Password (min 6 chars)</Label>
                        <Input type="password" value={regPassword} onChange={(e) => setRegPassword(e.target.value)} placeholder="Create password" required />
                      </div>
                      <div className="space-y-1">
                        <Label>Phone</Label>
                        <Input value={regPhone} onChange={(e) => setRegPhone(e.target.value)} placeholder="+1 (302) 555-0199" />
                      </div>
                      <div className="space-y-1">
                        <Label>Customer Type</Label>
                        <select
                          className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                          value={regClassification}
                          onChange={(e) => setRegClassification(e.target.value as CustomerClassification)}
                        >
                          <option value="individual">Individual</option>
                          <option value="business">Business</option>
                          <option value="organization">Organization</option>
                        </select>
                      </div>
                      <div className="space-y-1">
                        <Label>Opening Account Type</Label>
                        <select
                          className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                          value={regAccountType}
                          onChange={(e) => setRegAccountType(e.target.value as AccountTypeCode)}
                        >
                          {state.accountTypes.map((t) => (
                            <option key={t.code} value={t.code}>
                              {t.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-1">
                        <Label>Address</Label>
                        <Input value={regAddress} onChange={(e) => setRegAddress(e.target.value)} placeholder="City, State" />
                      </div>
                      <Button type="submit" className="sm:col-span-2 mt-2">
                        Open My Bank Account
                      </Button>
                    </form>
                  </TabsContent>
                </Tabs>
              )}

              {/* Optional Collapsible Demo Access */}
              <div className="border-t border-border pt-4">
                <button
                  type="button"
                  onClick={() => setShowDemo((v) => !v)}
                  className="flex w-full items-center justify-between text-xs font-semibold text-muted-foreground hover:text-foreground"
                >
                  <span>Testing? Use a sample Customer or Staff role</span>
                  {showDemo ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </button>
                {showDemo && (
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {state.users
                      .filter((u) => ["usr-cust-1", "usr-teller", "usr-loan-officer", "usr-branch-mgr", "usr-auditor", "usr-super-admin"].includes(u.id))
                      .map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => {
                            switchUser(u.id);
                            navigate({ to: "/banking" });
                          }}
                          className="rounded border border-border p-2 text-left text-xs hover:border-primary hover:bg-accent/30 transition-colors"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-semibold truncate">{u.fullName}</span>
                            <Badge variant="secondary" className="text-[10px]">
                              {ROLE_DEFINITIONS[u.role].label.split(" ")[0]}
                            </Badge>
                          </div>
                          <p className="text-[11px] text-muted-foreground truncate">{u.email}</p>
                        </button>
                      ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </PageShell>
  );
}
