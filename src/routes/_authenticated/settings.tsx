import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/crm/ui/PageHeader";
import { useCrm } from "@/crm/store";
import { OwnerAvatar } from "@/crm/ui/OwnerAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/settings")({
  component: SettingsPage,
});

function SettingsPage() {
  const data = useCrm((s) => s.data);
  const syncStatus = useCrm((s) => s.syncStatus);
  const syncError = useCrm((s) => s.syncError);
  const syncFromSupabase = useCrm((s) => s.syncFromSupabase);

  const syncLabel =
    syncStatus === "ready"
      ? "Connected"
      : syncStatus === "loading"
        ? "Syncing"
        : syncStatus === "error"
          ? "Needs attention"
          : "Idle";

  return (
    <div>
      <PageHeader
        title="Settings"
        description="Workspace configuration. Read-only placeholders for the MVP."
      />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card title="Database">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-medium">Supabase</div>
              <div className="text-xs text-muted-foreground">
                {syncError ?? "CRM records sync through the shared workspace snapshot."}
              </div>
            </div>
            <Badge variant={syncStatus === "error" ? "destructive" : "outline"}>{syncLabel}</Badge>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => void syncFromSupabase()}>
            Refresh
          </Button>
        </Card>
        <Card title="Profile">
          <p className="text-sm text-muted-foreground">Manage your personal preferences.</p>
          <Soon />
        </Card>
        <Card title="Team & users">
          <ul className="divide-y -mx-4">
            {data.users.map((u) => (
              <li key={u.id} className="flex items-center justify-between px-4 py-2 text-sm">
                <div className="flex items-center gap-2">
                  <OwnerAvatar user={u} size={24} />
                  <div>
                    <div>{u.name}</div>
                    <div className="text-xs text-muted-foreground">{u.email}</div>
                  </div>
                </div>
                <Badge variant="outline" className="capitalize">
                  {u.role}
                </Badge>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Pipeline stages">
          <div className="flex flex-wrap gap-1.5">
            {["New", "Contacted", "Proposal Sent", "Negotiation", "Won", "Lost"].map((s) => (
              <Badge key={s} variant="outline">
                {s}
              </Badge>
            ))}
          </div>
          <Soon />
        </Card>
        <Card title="Lead sources">
          <div className="flex flex-wrap gap-1.5">
            {["Website", "Referral", "Cold Outreach", "Event", "LinkedIn", "Other"].map((s) => (
              <Badge key={s} variant="outline">
                {s}
              </Badge>
            ))}
          </div>
          <Soon />
        </Card>
        <Card title="Roles & permissions">
          <div className="text-sm text-muted-foreground">
            Admin and Sales/User roles are defined. Permission rules will land in a future release.
          </div>
          <Soon />
        </Card>
      </div>
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-card border rounded-md">
      <div className="px-4 py-2.5 border-b text-sm font-medium">{title}</div>
      <div className="p-4 space-y-3">{children}</div>
    </div>
  );
}
function Soon() {
  return <p className="text-[11px] text-muted-foreground">Coming soon.</p>;
}
