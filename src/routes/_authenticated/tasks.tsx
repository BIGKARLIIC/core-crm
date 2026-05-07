import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useCrm } from "@/crm/store";
import { useDetailPanel } from "@/crm/panel-store";
import { PageHeader } from "@/crm/ui/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TASK_PRIORITIES, type Task } from "@/crm/types";
import { StatusBadge, RefBadge } from "@/crm/ui/StatusBadge";
import { OwnerAvatar } from "@/crm/ui/OwnerAvatar";
import { formatDate, isOverdue } from "@/crm/format";
import { EmptyState } from "@/crm/ui/EmptyState";
import { TaskFormDialog } from "@/crm/components/TaskFormDialog";
import { ConfirmDialog } from "@/crm/ui/ConfirmDialog";
import { Plus, Pencil, Trash2, Search } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/tasks")({
  component: TasksPage,
});

function TasksPage() {
  const data = useCrm((s) => s.data);
  const completeTask = useCrm((s) => s.completeTask);
  const deleteTask = useCrm((s) => s.deleteTask);
  const openPanel = useDetailPanel((s) => s.open);

  const [tab, setTab] = useState<"all" | "pending" | "completed" | "overdue">("all");
  const [q, setQ] = useState("");
  const [priority, setPriority] = useState("all");
  const [owner, setOwner] = useState("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState<Task | null>(null);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return data.tasks.filter((t) => {
      if (tab === "pending" && t.status !== "Pending") return false;
      if (tab === "completed" && t.status !== "Completed") return false;
      if (tab === "overdue" && !isOverdue(t.dueDate, t.status)) return false;
      if (priority !== "all" && t.priority !== priority) return false;
      if (owner !== "all" && t.assignedUserId !== owner) return false;
      if (needle && !t.title.toLowerCase().includes(needle)) return false;
      return true;
    });
  }, [data.tasks, tab, q, priority, owner]);

  const relatedLabel = (t: Task) => {
    if (!t.relatedType || !t.relatedId) return "—";
    if (t.relatedType === "lead") return data.leads.find((l) => l.id === t.relatedId)?.name ?? "—";
    if (t.relatedType === "contact") return data.contacts.find((c) => c.id === t.relatedId)?.name ?? "—";
    if (t.relatedType === "company") return data.companies.find((c) => c.id === t.relatedId)?.name ?? "—";
    if (t.relatedType === "deal") return data.deals.find((d) => d.id === t.relatedId)?.name ?? "—";
    return "—";
  };

  return (
    <div>
      <PageHeader
        title="Tasks"
        actions={<Button size="sm" onClick={() => { setEditing(null); setFormOpen(true); }}><Plus className="h-3.5 w-3.5 mr-1" /> Add task</Button>}
      />

      <Tabs value={tab} onValueChange={(v) => setTab(v as any)} className="mb-3">
        <TabsList className="h-8">
          <TabsTrigger value="all" className="text-xs">All</TabsTrigger>
          <TabsTrigger value="pending" className="text-xs">Pending</TabsTrigger>
          <TabsTrigger value="overdue" className="text-xs">Overdue</TabsTrigger>
          <TabsTrigger value="completed" className="text-xs">Completed</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="flex flex-wrap gap-2 mb-3">
        <div className="relative">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search tasks…" className="pl-7 h-8 w-64 text-sm" />
        </div>
        <Select value={priority} onValueChange={setPriority}>
          <SelectTrigger className="h-8 w-36 text-sm"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All priority</SelectItem>
            {TASK_PRIORITIES.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={owner} onValueChange={setOwner}>
          <SelectTrigger className="h-8 w-44 text-sm"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All owners</SelectItem>
            {data.users.map((u) => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="bg-card border rounded-md overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-6"><EmptyState title="No tasks found" description="No tasks match your filters." /></div>
        ) : (
          <div className="overflow-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-muted-foreground text-xs">
                <tr className="text-left">
                  <Th></Th><Th>Ref</Th><Th>Title</Th><Th>Related</Th><Th>Due</Th><Th>Priority</Th><Th>Status</Th><Th>Owner</Th><Th></Th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((t) => {
                  const overdue = isOverdue(t.dueDate, t.status);
                  const owner = data.users.find((u) => u.id === t.assignedUserId);
                  return (
                    <tr key={t.id} className="border-t hover:bg-muted/30">
                      <Td>
                        <Checkbox checked={t.status === "Completed"} onCheckedChange={() => {
                          if (t.status !== "Completed") { completeTask(t.id); toast.success("Task completed"); }
                        }} />
                      </Td>
                      <Td><RefBadge refId={t.ref} /></Td>
                      <Td className="font-medium">{t.title}</Td>
                      <Td>
                        {t.relatedType && t.relatedId ? (
                          <button className="text-xs underline-offset-2 hover:underline" onClick={() => openPanel(t.relatedType!, t.relatedId!)}>
                            {relatedLabel(t)}
                          </button>
                        ) : "—"}
                      </Td>
                      <Td className="text-xs">{formatDate(t.dueDate)}</Td>
                      <Td><StatusBadge status={t.priority} /></Td>
                      <Td><StatusBadge status={overdue ? "Overdue" : t.status} /></Td>
                      <Td><OwnerAvatar user={owner} /></Td>
                      <Td>
                        <div className="flex gap-1">
                          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => { setEditing(t); setFormOpen(true); }}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setDeleting(t)}>
                            <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                          </Button>
                        </div>
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <TaskFormDialog open={formOpen} onOpenChange={setFormOpen} task={editing} />
      <ConfirmDialog
        open={!!deleting} onOpenChange={(v) => !v && setDeleting(null)}
        title={`Delete task "${deleting?.title}"?`}
        onConfirm={() => { if (deleting) { deleteTask(deleting.id); toast.success("Task deleted"); } setDeleting(null); }}
      />
    </div>
  );
}

function Th({ children }: { children?: React.ReactNode }) { return <th className="px-3 py-2 font-medium whitespace-nowrap">{children}</th>; }
function Td({ children, className = "" }: { children?: React.ReactNode; className?: string }) {
  return <td className={`px-3 py-2 ${className}`}>{children}</td>;
}
