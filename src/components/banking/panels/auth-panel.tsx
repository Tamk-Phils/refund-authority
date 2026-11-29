import { useState } from "react";
import { ShieldCheck, KeyRound, UserPlus, Lock, Smartphone, LogIn } from "lucide-react";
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

export function AuthPanel() {
  const { state, run, switchUser } = useBanking();
  const [email, setEmail] = useState("alex.morgan@client.example");
  const [password, setPassword] = useState("demo1234");
  const [otp, setOtp] = useState("");
  const [lastDemoOtp, setLastDemoOtp] = useState<string | null>(null);

  // Registration state
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("SecurePass123!");
  const [regPhone, setRegPhone] = useState("+1-302-555-0199");
  const [regAddress, setRegAddress] = useState("100 Main St, Wilmington, DE");
  const [regClassification, setRegClassification] = useState<CustomerClassification>("individual");
  const [regAccountType, setRegAccountType] = useState<AccountTypeCode>("savings");

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const res = run((s) => loginUser(s, email, password));
    if (res.data?.requires2fa && res.data.otpCode) {
      setLastDemoOtp(res.data.otpCode);
      setOtp(res.data.otpCode);
    }
  };

  const handleVerify2fa = (e: React.FormEvent) => {
    e.preventDefault();
    run((s) => verify2faOtp(s, otp));
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regName || !regEmail) return;
    const res = run((s) =>
      registerCustomer(s, {
        fullName: regName,
        email: regEmail,
        password: regPassword,
        phone: regPhone,
        address: regAddress,
        country: "US",
        dateOfBirth: "1992-06-15",
        classification: regClassification,
        branchId: state.branches[0]?.id ?? "br-hq",
        initialAccountType: regAccountType,
      }),
    );
    if (res.ok && res.data) {
      switchUser(res.data.userId);
    }
  };

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-4 md:p-8">
      <div className="w-full max-w-5xl grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3 border-border">
          <CardHeader>
            <div className="flex items-center gap-2 text-primary mb-1">
              <ShieldCheck className="h-5 w-5" />
              <span className="eyebrow">Summit Core Banking Platform</span>
            </div>
            <CardTitle className="text-2xl">Secure Authentication & Onboarding</CardTitle>
            <CardDescription>
              Role-based sign-in with 2FA OTP verification, failed-attempt account lockout, and instant customer onboarding.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {state.pending2fa ? (
              <form onSubmit={handleVerify2fa} className="space-y-4">
                <div className="rounded-md border border-primary/30 bg-accent/50 p-4 text-sm">
                  <div className="flex items-center gap-2 font-semibold text-foreground">
                    <Smartphone className="h-4 w-4 text-primary" />
                    Two-Factor Authentication Required
                  </div>
                  <p className="mt-1 text-muted-foreground">
                    An SMS OTP was sent to your registered phone.
                    {lastDemoOtp && (
                      <span className="ml-1 font-mono font-bold text-primary">
                        Demo OTP: {lastDemoOtp}
                      </span>
                    )}
                  </p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="otp">6-Digit OTP Code</Label>
                  <Input
                    id="otp"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="Enter 6-digit code"
                    maxLength={6}
                  />
                </div>
                <div className="flex gap-2">
                  <Button type="submit" className="flex-1">
                    <KeyRound className="mr-2 h-4 w-4" /> Verify & Sign In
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
              <Tabs defaultValue="login">
                <TabsList className="grid w-full grid-cols-2 mb-4">
                  <TabsTrigger value="login">
                    <LogIn className="mr-2 h-4 w-4" /> Customer & Staff Login
                  </TabsTrigger>
                  <TabsTrigger value="register">
                    <UserPlus className="mr-2 h-4 w-4" /> New Customer Registration
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="login">
                  <form onSubmit={handleLogin} className="space-y-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="login-email">Email Address</Label>
                      <Input
                        id="login-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="login-pass">Password (demo password: demo1234)</Label>
                      <Input
                        id="login-pass"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                      />
                    </div>
                    <Button type="submit" className="w-full">
                      <Lock className="mr-2 h-4 w-4" /> Authenticate
                    </Button>
                    <p className="text-xs text-muted-foreground">
                      Security policy: {state.config.limits.maxFailedLoginAttempts} failed attempts lock the account for{" "}
                      {state.config.limits.lockoutMinutes} minutes.
                    </p>
                  </form>
                </TabsContent>

                <TabsContent value="register">
                  <form onSubmit={handleRegister} className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1 sm:col-span-2">
                      <Label>Full Name / Organization Name</Label>
                      <Input value={regName} onChange={(e) => setRegName(e.target.value)} placeholder="Jane Doe" required />
                    </div>
                    <div className="space-y-1">
                      <Label>Email</Label>
                      <Input type="email" value={regEmail} onChange={(e) => setRegEmail(e.target.value)} placeholder="jane@example.com" required />
                    </div>
                    <div className="space-y-1">
                      <Label>Password</Label>
                      <Input type="password" value={regPassword} onChange={(e) => setRegPassword(e.target.value)} required />
                    </div>
                    <div className="space-y-1">
                      <Label>Phone</Label>
                      <Input value={regPhone} onChange={(e) => setRegPhone(e.target.value)} />
                    </div>
                    <div className="space-y-1">
                      <Label>Classification</Label>
                      <select
                        className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                        value={regClassification}
                        onChange={(e) => setRegClassification(e.target.value as CustomerClassification)}
                      >
                        <option value="individual">Individual</option>
                        <option value="business">Business</option>
                        <option value="organization">Organization</option>
                        <option value="vip">VIP</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <Label>Initial Account Type</Label>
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
                      <Input value={regAddress} onChange={(e) => setRegAddress(e.target.value)} />
                    </div>
                    <Button type="submit" className="sm:col-span-2 mt-2">
                      Create Customer Profile & Bank Account
                    </Button>
                  </form>
                </TabsContent>
              </Tabs>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2 border-border">
          <CardHeader>
            <CardTitle className="text-lg">Quick Role Demo Access</CardTitle>
            <CardDescription>
              All 8 recommended banking roles from the specification. Click any user to enter immediately.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 max-h-[480px] overflow-y-auto">
            {state.users.slice(0, 8).map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => switchUser(u.id)}
                className="w-full text-left rounded-md border border-border p-2.5 hover:border-primary hover:bg-accent/30 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm text-foreground">{u.fullName}</span>
                  <Badge variant="secondary" className="text-[11px]">
                    {ROLE_DEFINITIONS[u.role].label}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">{u.email}</p>
              </button>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
