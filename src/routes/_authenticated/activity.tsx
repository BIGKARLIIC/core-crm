import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useCrm } from "@/crm/store";
import { useDetailPanel } from "@/crm/panel-store";
import { PageHeader } from "@/crm/ui/PageHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatRelative } from "@/crm/format";
import { EmptyState } from "@/crm/ui/EmptyState";
import { OwnerAvatar } from "@/crm/ui/OwnerAvatar";

export const Route = createFileRoute("/_authenticated/activity")({
  component: ActivityPage,
});

const ACT_TYPES = [
  "lead_created", "lead_converted", "contact_created", "company_created",
  "deal_created", "deal_stage_changed", "task_created", "task_completed", "note_added",
];

function ActivityPage() {
  const data = useCrm((s) => s.data);
  const open = useDetailPanel((s) => s.open);
  const [type, setType] = useState("all");
  const [related, setRelated] = useState("all");

  const activities = useMemo(() => {
    return data.activities
      .filter((a) => (type === "all" || a.type === type) && (related === "all" || a.relatedType === related))
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  }, [data.activities, type, related]);

  return (
    <div>
      <PageHeader title="Notes / Activity" description="Everything that happens across your CRM." />
      <Tabs defaultValue="activity">
        <TabsList className="h-8">
          <TabsTrigger value="activity" className="text-xs">Activity</TabsTrigger>
          <TabsTrigger value="notes" className="text-xs">Notes</TabsTrigger>
        </TabsList>

        <TabsContent value="activity" className="mt-3">
          <div className="flex flex-wrap gap-2 mb-3">
            <Select value={type} onValueChange={setType}>
              <SelectTrigger className="h-8 w-52 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                {ACT_TYPES.map((t) => <SelectItem key={t} value={t}>{t.replaceAll("_", " ")}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={related} onValueChange={setRelated}>
              <SelectTrigger className="h-8 w-44 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All related</SelectItem>
                <SelectItem value="lead">Leads</SelectItem>
                <SelectItem value="contact">Contacts</SelectItem>
                <SelectItem value="company">Companies</SelectItem>
                <SelectItem value="deal">Deals</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="bg-card border rounded-md">
            {activities.length === 0 ? (
              <div className="p-6"><EmptyState title="No activity yet" /></div>
            ) : (
              <ul className="divide-y">
                {activities.map((a) => {
                  const u = data.users.find((x) => x.id === a.createdByUserId);
                  return (
                    <li key={a.id} className="px-3 py-2 hover:bg-muted/30 cursor-pointer flex items-center justify-between" onClick={() => open(a.relatedType, a.relatedId)}>
                      <div className="flex items-center gap-2">
                        <OwnerAvatar user={u} size={20} />
                        <div>
                          <div className="text-sm">{a.message}</div>
                          <div className="text-[11px] text-muted-foreground">{a.relatedType} · {a.type.replaceAll("_", " ")}</div>
                        </div>
                      </div>
                      <span className="text-xs text-muted-foreground">{formatRelative(a.createdAt)}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </TabsContent>

        <TabsContent value="notes" className="mt-3">
          <div className="bg-card border rounded-md">
            {data.notes.length === 0 ? (
              <div className="p-6"><EmptyState title="No notes yet" /></div>
            ) : (
              <ul className="divide-y">
                {data.notes.map((n) => {
                  const u = data.users.find((x) => x.id === n.createdByUserId);
                  return (
                    <li key={n.id} className="px-3 py-2 hover:bg-muted/30 cursor-pointer" onClick={() => open(n.relatedType, n.relatedId)}>
                      <div className="text-sm whitespace-pre-wrap">{n.content}</div>
                      <div className="text-[11px] text-muted-foreground mt-1">{u?.name} · {n.relatedType} · {formatRelative(n.createdAt)}</div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
