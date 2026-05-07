import { createFileRoute } from "@tanstack/react-router";
import { useCrm } from "@/crm/store";
import { PageHeader } from "@/crm/ui/PageHeader";
import { formatCurrency, formatRelative, isOverdue } from "@/crm/format";
import { useDetailPanel } from "@/crm/panel-store";
import { Users, Briefcase, Trophy, ListTodo, AlertCircle } from "lucide-react";
import { EmptyState } from "@/crm/ui/EmptyState";
import { StatusBadge } from "@/crm/ui/StatusBadge";

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: Dashboard,
});

function Dashboard() {
  const data = useCrm((s) => s.data);
  const open = useDetailPanel((s) => s.open);

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1);

  const totalLeads = data.leads.length;
  const openDeals = data.deals.filter((d) => d.stage !== "Won" && d.stage !== "Lost");
  const dealsWon = data.deals.filter((d) => d.stage === "Won");
  const tasksDueToday = data.tasks.filter((t) => t.dueDate && new Date(t.dueDate) >= today && new Date(t.dueDate) < tomorrow && t.status !== "Completed");
  const overdue = data.tasks.filter((t) => isOverdue(t.dueDate, t.status));
  const recentActivities = data.activities.slice(0, 8);
  const upcoming = data.tasks
    .filter((t) => t.status !== "Completed" && t.dueDate)
    .sort((a, b) => (a.dueDate! < b.dueDate! ? -1 : 1))
    .slice(0, 6);

  const pipelineStages = ["New", "Contacted", "Proposal Sent", "Negotiation", "Won", "Lost"] as const;

  return (
    <div>
      <PageHeader title="Dashboard" description="Pipeline overview and follow-ups." />
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-5">
        <StatCard icon={<Users className="h-4 w-4" />} label="Total leads" value={totalLeads} />
        <StatCard icon={<Briefcase className="h-4 w-4" />} label="Open deals" value={openDeals.length} sub={formatCurrency(openDeals.reduce((s, d) => s + d.value, 0))} />
        <StatCard icon={<Trophy className="h-4 w-4" />} label="Deals won" value={dealsWon.length} sub={formatCurrency(dealsWon.reduce((s, d) => s + d.value, 0))} />
        <StatCard icon={<ListTodo className="h-4 w-4" />} label="Due today" value={tasksDueToday.length} />
        <StatCard icon={<AlertCircle className="h-4 w-4" />} label="Overdue" value={overdue.length} tone={overdue.length ? "danger" : undefined} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-card border rounded-md">
          <div className="px-4 py-2.5 border-b text-sm font-medium">Recent activity</div>
          <div className="p-2">
            {recentActivities.length === 0 ? (
              <EmptyState title="No activity yet" />
            ) : (
              <ul className="divide-y">
                {recentActivities.map((a) => (
                  <li key={a.id} className="px-2 py-2 text-sm hover:bg-muted/40 cursor-pointer rounded" onClick={() => open(a.relatedType, a.relatedId)}>
                    <div className="flex justify-between items-start gap-3">
                      <span>{a.message}</span>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">{formatRelative(a.createdAt)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="bg-card border rounded-md">
          <div className="px-4 py-2.5 border-b text-sm font-medium">Upcoming tasks</div>
          <div className="p-2">
            {upcoming.length === 0 ? (
              <EmptyState title="No tasks due" description="You're all caught up." />
            ) : (
              <ul className="divide-y">
                {upcoming.map((t) => (
                  <li key={t.id} className="px-2 py-2 text-sm flex justify-between items-center">
                    <span className="truncate">{t.title}</span>
                    <StatusBadge status={isOverdue(t.dueDate, t.status) ? "Overdue" : t.priority} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <div className="bg-card border rounded-md mt-4">
        <div className="px-4 py-2.5 border-b text-sm font-medium">Pipeline summary</div>
        <div className="grid grid-cols-2 md:grid-cols-6 divide-x">
          {pipelineStages.map((stage) => {
            const ds = data.deals.filter((d) => d.stage === stage);
            return (
              <div key={stage} className="p-3">
                <div className="text-xs text-muted-foreground">{stage}</div>
                <div className="text-base font-semibold mt-0.5">{ds.length}</div>
                <div className="text-xs text-muted-foreground">{formatCurrency(ds.reduce((s, d) => s + d.value, 0))}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, sub, tone }: { icon: React.ReactNode; label: string; value: React.ReactNode; sub?: string; tone?: "danger" }) {
  return (
    <div className="bg-card border rounded-md p-3">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">{icon} {label}</div>
      <div className={`text-2xl font-semibold mt-1 ${tone === "danger" ? "text-rose-600" : ""}`}>{value}</div>
      {sub && <div className="text-xs text-muted-foreground">{sub}</div>}
    </div>
  );
}
