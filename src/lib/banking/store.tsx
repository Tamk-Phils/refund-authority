import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import { createSeedState } from "./seed";
import type { EngineResult } from "./engine";
import { hasPermission } from "./rbac";
import type { BankingState, BankingUser, Customer } from "./types";

const STORAGE_KEY = "summit_core_banking_v2";

interface BankingContextValue {
  state: BankingState;
  currentUser: BankingUser | null;
  currentCustomer: Customer | null;
  can: (permission: string) => boolean;
  run: <T>(fn: (s: BankingState) => EngineResult<T>) => EngineResult<T>;
  updateState: (updater: (s: BankingState) => BankingState, toastMsg?: string) => void;
  switchUser: (userId: string) => void;
  signOut: () => void;
  resetDemo: () => void;
}

const BankingContext = createContext<BankingContextValue | null>(null);

export function BankingProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<BankingState>(() => createSeedState());
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as BankingState;
        if (parsed && parsed.version === 2 && Array.isArray(parsed.accounts)) {
          setState({
            ...parsed,
            refundClaims: Array.isArray(parsed.refundClaims) ? parsed.refundClaims : [],
          });
        }
      }
    } catch {
      // ignore corrupted storage
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state, hydrated]);

  const currentUser = useMemo(
    () => state.users.find((u) => u.id === state.currentUserId) ?? null,
    [state.users, state.currentUserId],
  );

  const currentCustomer = useMemo(() => {
    if (!currentUser) return null;
    return state.customers.find((c) => c.userId === currentUser.id) ?? state.customers[0] ?? null;
  }, [currentUser, state.customers]);

  const can = useCallback(
    (permission: string) => hasPermission(currentUser?.role, permission, state.rolePermissions),
    [currentUser?.role, state.rolePermissions],
  );

  const run = useCallback(<T,>(fn: (s: BankingState) => EngineResult<T>): EngineResult<T> => {
    let result!: EngineResult<T>;
    setState((prev) => {
      result = fn(prev);
      return result.state;
    });
    if (result.ok) {
      toast.success(result.message);
    } else {
      toast.error(result.message);
    }
    return result;
  }, []);

  const updateState = useCallback(
    (updater: (s: BankingState) => BankingState, toastMsg?: string) => {
      setState((prev) => updater(prev));
      if (toastMsg) toast.success(toastMsg);
    },
    [],
  );

  const switchUser = useCallback((userId: string) => {
    setState((prev) => {
      const user = prev.users.find((u) => u.id === userId);
      if (!user) return prev;
      toast.info(`Switched active user to ${user.fullName} (${user.role.replace("_", " ")})`);
      return { ...prev, currentUserId: userId, pending2fa: null };
    });
  }, []);

  const signOut = useCallback(() => {
    setState((prev) => ({
      ...prev,
      currentUserId: null,
      pending2fa: null,
      sessions: prev.sessions.map((s) =>
        s.userId === prev.currentUserId ? { ...s, active: false } : s,
      ),
    }));
    toast.info("Signed out securely.");
  }, []);

  const resetDemo = useCallback(() => {
    const fresh = createSeedState();
    setState(fresh);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
    toast.success("Core banking state reset to balanced seed data.");
  }, []);

  const value = useMemo(
    () => ({
      state,
      currentUser,
      currentCustomer,
      can,
      run,
      updateState,
      switchUser,
      signOut,
      resetDemo,
    }),
    [state, currentUser, currentCustomer, can, run, updateState, switchUser, signOut, resetDemo],
  );

  return <BankingContext.Provider value={value}>{children}</BankingContext.Provider>;
}

export function useBanking() {
  const ctx = useContext(BankingContext);
  if (!ctx) throw new Error("useBanking must be used inside BankingProvider");
  return ctx;
}

export function formatMoney(amount: number, currency = "USD"): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (v: string | number) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = [headers.map(escape).join(","), ...rows.map((r) => r.map(escape).join(","))].join(
    "\n",
  );
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
