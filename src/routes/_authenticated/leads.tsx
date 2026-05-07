import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useCrm, getLastActivityAt, getNextTask } from "@/crm/store";
import { useDetailPanel } from "@/crm/panel-store";
import { PageHeader } from "@/crm/ui/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LEAD_SOURCES, LEAD_STATUSES, type Lead } from "@/crm/types";
import { StatusBadge, RefBadge } from "@/crm/ui/StatusBadge";
import { OwnerAvatar } from "@/crm/ui/OwnerAvatar";
import { formatDate, formatRelative } from "@/crm/format";
import { EmptyState } from "@/crm/ui/EmptyState";
import { LeadFormDialog } from "@/crm/components/LeadFormDialog";
import { ConfirmDialog } from "@/crm/ui/ConfirmDialog";
import { Plus, Pencil, Trash2, Search } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/leads")({
  component: LeadsPage,
});

function LeadsPage() {
  const data = useCrm((s) => s.data);
  const deleteLead = useCrm((s) => s.deleteLead);
  const open = useDetailPanel((s) => s.open);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<string>("all");
  const [source, setSource] = useState<string>("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Lead | null>(null);
  const [deleting, setDeleting] = useState<Lead | null>(null);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return data.leads.filter((l) => {
      if (status !== "all" && l.status !== status) return false;
      if (source !== "all" && l.source !== source) return false;
      if (needle && !`${l.name} ${l.email} ${l.companyName ?? ""}`.toLowerCase().includes(needle)) return false;
      return true;
    });
  }, [data.leads, q, status, source]);

  return (
    <div>
      <PageHeader
        title="Leads"
        description="Track and qualify incoming leads."
        actions={
          <Button size="sm" onClick={() => { setEditing(null); setFormOpen(true); }}>
            <Plus className="h-3.5 w-3.5 mr-1" /> Add lead
          </Button>
        }
      />
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <div className="relative">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search leads…" className="pl-7 h-8 w-64 text-sm" />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="h-8 w-40 text-sm"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {LEAD_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={source} onValueChange={setSource}>
          <SelectTrigger className="h-8 w-40 text-sm"><SelectValue placeholder="Source" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All sources</SelectItem>
            {LEAD_SOURCES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="bg-card border rounded-md overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-6"><EmptyState title="No leads found" description="Try a different filter or add a new lead." /></div>
        ) : (
          <div className="overflow-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-muted-foreground text-xs">
                <tr className="text-left">
                  <Th>Ref</Th><Th>Name</Th><Th>Email</Th><Th>Phone</Th><Th>Company</Th>
                  <Th>Status</Th><Th>Source</Th><Th>Owner</Th><Th>Last activity</Th><Th>Next task</Th><Th>Created</Th><Th></Th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((l) => {
                  const owner = data.users.find((u) => u.id === l.assignedUserId);
                  const next = getNextTask(data, "lead", l.id);
                  const last = getLastActivityAt(data, "lead", l.id);
                  return (
                    <tr key={l.id} className="border-t hover:bg-muted/30 cursor-pointer" onClick={() => open("lead", l.id)}>
                      <Td><RefBadge refId={l.ref} /></Td>
                      <Td className="font-medium">{l.name}</Td>
                      <Td className="text-muted-foreground">{l.email}</Td>
                      <Td className="text-muted-foreground">{l.phone ?? "—"}</Td>
                      <Td>{l.companyName ?? "—"}</Td>
                      <Td><StatusBadge status={l.status} /></Td>
                      <Td className="text-muted-foreground">{l.source}</Td>
                      <Td><OwnerAvatar user={owner} /></Td>
                      <Td className="text-muted-foreground text-xs">{formatRelative(last)}</Td>
                      <Td className="text-xs">{next ? `${next.title} · ${formatDate(next.dueDate)}` : <span className="text-muted-foreground">—</span>}</Td>
                      <Td className="text-muted-foreground text-xs">{formatDate(l.createdAt)}</Td>
                      <Td onClick={(e) => e.stopPropagation()}>
                        <div className="flex gap-1">
                          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => { setEditing(l); setFormOpen(true); }}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setDeleting(l)}>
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

      <LeadFormDialog open={formOpen} onOpenChange={setFormOpen} lead={editing} />
      <ConfirmDialog
        open={!!deleting} onOpenChange={(v) => !v && setDeleting(null)}
        title={`Delete lead "${deleting?.name}"?`}
        description={<p className="text-sm text-muted-foreground">Linked notes and activities will also be removed. Tasks will be unlinked.</p>}
        onConfirm={() => { if (deleting) { deleteLead(deleting.id); toast.success("Lead deleted"); } setDeleting(null); }}
      />
    </div>
  );
}

function Th({ children }: { children?: React.ReactNode }) {
  return <th className="px-3 py-2 font-medium whitespace-nowrap">{children}</th>;
}
function Td({ children, className = "", onClick }: { children?: React.ReactNode; className?: string; onClick?: (e: React.MouseEvent) => void }) {
  return <td className={`px-3 py-2 ${className}`} onClick={onClick}>{children}</td>;
}
