import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Landmark,
  ArrowDownUp,
  Send,
  BookOpen,
  CreditCard,
  HandCoins,
  Receipt,
  ArrowLeftRight,
  Building2,
  ShieldCheck,
  BarChart3,
  Bell,
  LogOut,
  Menu,
  X,
  Home,
  BadgeDollarSign,
} from "lucide-react";
import { useBanking } from "@/lib/banking/store";
import { canAccessPortal, ROLE_DEFINITIONS } from "@/lib/banking/rbac";
import type { PortalId } from "@/lib/banking/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CustomerOverviewPanel } from "./panels/customer-overview-panel";
import { AccountsPanel } from "./panels/accounts-panel";
import { DepositsWithdrawalsPanel } from "./panels/deposits-withdrawals-panel";
import { TransfersPanel } from "./panels/transfers-panel";
import { TransactionsPanel } from "./panels/transactions-panel";
import { CardsPanel } from "./panels/cards-panel";
import { LoansPanel } from "./panels/loans-panel";
import { BillsSavingsPanel } from "./panels/bills-savings-panel";
import { FxAtmPanel } from "./panels/fx-atm-panel";
import { StaffBranchPanel } from "./panels/staff-branch-panel";
import { SecurityCompliancePanel } from "./panels/security-compliance-panel";
import { ReportsAdminPanel } from "./panels/reports-admin-panel";
import { RefundsPanel } from "./panels/refunds-panel";

interface NavItem {
  id: string;
  label: string;
  group: "Everyday Banking" | "Cards, Loans & Wealth" | "Bank Operations";
  icon: typeof LayoutDashboard;
  portals: PortalId[];
}

const NAV_ITEMS: NavItem[] = [
  {
    id: "overview",
    label: "Dashboard",
    group: "Everyday Banking",
    icon: LayoutDashboard,
    portals: ["customer", "staff", "admin", "management"],
  },
  {
    id: "accounts",
    label: "Bank Accounts",
    group: "Everyday Banking",
    icon: Landmark,
    portals: ["customer", "staff", "admin"],
  },
  {
    id: "deposits",
    label: "Deposits & Withdrawals",
    group: "Everyday Banking",
    icon: ArrowDownUp,
    portals: ["customer", "staff"],
  },
  {
    id: "transfers",
    label: "Money Transfers",
    group: "Everyday Banking",
    icon: Send,
    portals: ["customer", "staff"],
  },
  {
    id: "transactions",
    label: "Transactions & Ledger",
    group: "Everyday Banking",
    icon: BookOpen,
    portals: ["customer", "staff", "admin", "management"],
  },
  {
    id: "refunds",
    label: "Refunds & Disputes",
    group: "Everyday Banking",
    icon: BadgeDollarSign,
    portals: ["customer", "staff", "admin", "management"],
  },
  {
    id: "cards",
    label: "Cards",
    group: "Cards, Loans & Wealth",
    icon: CreditCard,
    portals: ["customer", "staff", "admin"],
  },
  {
    id: "loans",
    label: "Loans & Credit",
    group: "Cards, Loans & Wealth",
    icon: HandCoins,
    portals: ["customer", "staff", "management"],
  },
  {
    id: "bills",
    label: "Bills & Savings",
    group: "Cards, Loans & Wealth",
    icon: Receipt,
    portals: ["customer", "staff"],
  },
  {
    id: "fx",
    label: "Foreign Exchange & ATMs",
    group: "Cards, Loans & Wealth",
    icon: ArrowLeftRight,
    portals: ["customer", "staff", "admin"],
  },
  {
    id: "staff",
    label: "Customers, Staff & Branches",
    group: "Bank Operations",
    icon: Building2,
    portals: ["staff", "admin", "management"],
  },
  {
    id: "security",
    label: "Security & Compliance",
    group: "Bank Operations",
    icon: ShieldCheck,
    portals: ["admin", "management"],
  },
  {
    id: "reports",
    label: "Reports & Admin",
    group: "Bank Operations",
    icon: BarChart3,
    portals: ["admin", "management"],
  },
];

const PORTALS: { id: PortalId; label: string }[] = [
  { id: "customer", label: "Customer" },
  { id: "staff", label: "Staff" },
  { id: "admin", label: "Admin" },
  { id: "management", label: "Management" },
];

export function BankingShell() {
  const { state, currentUser, signOut, updateState } = useBanking();
  const navigate = useNavigate();
  const [portal, setPortal] = useState<PortalId>(
    currentUser?.role === "customer" ? "customer" : "staff",
  );
  const [activeTab, setActiveTab] = useState("overview");
  const [showNotifs, setShowNotifs] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);

  if (!currentUser) return null;

  const allowedPortals = PORTALS.filter((p) => canAccessPortal(currentUser.role, p.id));
  const effectivePortal = allowedPortals.some((p) => p.id === portal)
    ? portal
    : (allowedPortals[0]?.id ?? "customer");

  const visibleNav = NAV_ITEMS.filter((n) => n.portals.includes(effectivePortal));
  const effectiveTab = visibleNav.some((n) => n.id === activeTab)
    ? activeTab
    : (visibleNav[0]?.id ?? "overview");

  const groupedNav = (["Everyday Banking", "Cards, Loans & Wealth", "Bank Operations"] as const)
    .map((group) => ({
      group,
      items: visibleNav.filter((i) => i.group === group),
    }))
    .filter((g) => g.items.length > 0);

  const myNotifs = state.notifications.filter(
    (n) => n.userId === currentUser.id || currentUser.role === "super_admin",
  );
  const unreadCount = myNotifs.filter((n) => !n.isRead).length;

  const handleSignOut = () => {
    signOut();
    navigate({ to: "/" });
  };

  const renderPanel = () => {
    switch (effectiveTab) {
      case "overview":
        return <CustomerOverviewPanel onNavigate={setActiveTab} />;
      case "accounts":
        return <AccountsPanel />;
      case "deposits":
        return <DepositsWithdrawalsPanel />;
      case "transfers":
        return <TransfersPanel />;
      case "transactions":
        return <TransactionsPanel />;
      case "refunds":
        return <RefundsPanel />;
      case "cards":
        return <CardsPanel />;
      case "loans":
        return <LoansPanel />;
      case "bills":
        return <BillsSavingsPanel />;
      case "fx":
        return <FxAtmPanel />;
      case "staff":
        return <StaffBranchPanel />;
      case "security":
        return <SecurityCompliancePanel />;
      case "reports":
        return <ReportsAdminPanel />;
      default:
        return <CustomerOverviewPanel onNavigate={setActiveTab} />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
        <div className="flex h-14 items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="lg:hidden"
              onClick={() => setMobileMenu((v) => !v)}
              aria-label="Toggle sidebar"
            >
              {mobileMenu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <Link to="/" className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0E8A8C] text-white font-display font-extrabold text-sm">
                $
              </span>
              <div className="leading-none">
                <span className="block font-display text-sm font-bold tracking-tight lowercase">
                  summit bank
                </span>
                <span className="block text-[10px] uppercase tracking-widest text-muted-foreground">
                  Online Banking
                </span>
              </div>
            </Link>

            {allowedPortals.length > 1 && (
              <div className="hidden md:flex items-center gap-1 ml-4 rounded-md bg-muted p-1">
                {allowedPortals.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPortal(p.id)}
                    className={`rounded px-2.5 py-1 text-xs font-semibold transition-colors ${
                      effectivePortal === p.id
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            )}
            {allowedPortals.length > 1 && (
              <select
                className="md:hidden h-8 max-w-28 rounded-md border border-input bg-background px-2 text-xs"
                aria-label="Select banking portal"
                value={effectivePortal}
                onChange={(event) => setPortal(event.target.value as PortalId)}
              >
                {allowedPortals.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button asChild size="sm" variant="ghost" className="hidden sm:inline-flex h-8 text-xs">
              <Link to="/">
                <Home className="mr-1.5 h-3.5 w-3.5" /> Website Home
              </Link>
            </Button>

            <div className="hidden md:flex items-center gap-2 rounded-md border border-border px-2.5 py-1 text-xs">
              <span className="font-semibold">{currentUser.fullName}</span>
              <Badge variant="secondary" className="text-[10px]">
                {ROLE_DEFINITIONS[currentUser.role].label}
              </Badge>
            </div>

            <Button
              size="icon"
              variant="ghost"
              className="relative h-8 w-8"
              onClick={() => setShowNotifs((v) => !v)}
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                  {unreadCount}
                </span>
              )}
            </Button>

            <Button size="sm" variant="outline" className="h-8 text-xs" onClick={handleSignOut}>
              <LogOut className="mr-1.5 h-3.5 w-3.5" /> Sign Out
            </Button>
          </div>
        </div>
      </header>

      {/* Notification Drawer */}
      {showNotifs && (
        <div className="fixed right-4 top-16 z-50 w-80 max-h-[70vh] overflow-y-auto rounded-md border border-border bg-background p-3 shadow-xl space-y-2">
          <div className="flex items-center justify-between border-b border-border pb-2">
            <span className="text-sm font-bold">Notifications ({myNotifs.length})</span>
            <Button
              size="sm"
              variant="ghost"
              className="h-6 text-xs"
              onClick={() =>
                updateState((s) => ({
                  ...s,
                  notifications: s.notifications.map((n) => ({ ...n, isRead: true })),
                }))
              }
            >
              Mark all read
            </Button>
          </div>
          {myNotifs.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted-foreground">No notifications yet.</p>
          ) : (
            myNotifs.slice(0, 12).map((n) => (
              <div
                key={n.id}
                className={`rounded border p-2 text-xs ${n.isRead ? "border-border" : "border-primary/40 bg-accent/20"}`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{n.title}</span>
                  <Badge variant="outline" className="text-[9px] uppercase">
                    {n.channel}
                  </Badge>
                </div>
                <p className="text-muted-foreground mt-0.5">{n.message}</p>
              </div>
            ))
          )}
        </div>
      )}

      {/* Main Workspace */}
      <div className="relative flex flex-1 min-w-0">
        {mobileMenu && (
          <button
            type="button"
            aria-label="Close navigation"
            className="fixed inset-14 z-20 bg-black/40 lg:hidden"
            onClick={() => setMobileMenu(false)}
          />
        )}
        <aside
          className={`${
            mobileMenu ? "block fixed inset-y-14 left-0 z-30" : "hidden"
          } lg:block w-60 shrink-0 border-r border-border bg-sidebar text-sidebar-foreground p-3 space-y-4 overflow-y-auto`}
        >
          {groupedNav.map((section) => (
            <div key={section.group} className="space-y-1">
              <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-ink-muted">
                {section.group}
              </p>
              {section.items.map((item) => {
                const Icon = item.icon;
                const active = effectiveTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenu(false);
                    }}
                    className={`w-full flex items-center gap-2.5 rounded-md px-3 py-2 text-xs font-semibold transition-colors ${
                      active
                        ? "bg-sidebar-primary text-sidebar-primary-foreground"
                        : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </aside>

        <main className="min-w-0 flex-1 p-3 sm:p-4 md:p-6 max-w-7xl w-full mx-auto">
          {renderPanel()}
        </main>
      </div>
    </div>
  );
}
