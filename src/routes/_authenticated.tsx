import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { AppShell } from "@/crm/components/AppShell";

export const Route = createFileRoute("/_authenticated")({
  beforeLoad: () => {
    if (typeof window !== "undefined") {
      const id = localStorage.getItem("crm-session-v1");
      if (!id) throw redirect({ to: "/login" });
    }
  },
  component: () => (
    <AppShell>
      <Outlet />
    </AppShell>
  ),
});
