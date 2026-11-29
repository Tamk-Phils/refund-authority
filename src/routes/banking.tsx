import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useBanking } from "@/lib/banking/store";
import { BankingShell } from "@/components/banking/banking-shell";

export const Route = createFileRoute("/banking")({
  component: BankingPortalPage,
  head: () => ({
    meta: [{ title: "Online Banking — Summit Bank" }],
  }),
});

function BankingPortalPage() {
  const { currentUser } = useBanking();
  const navigate = useNavigate();

  useEffect(() => {
    if (!currentUser) {
      navigate({ to: "/auth", search: { mode: "login" } });
    }
  }, [currentUser, navigate]);

  if (!currentUser) return null;

  return <BankingShell />;
}
