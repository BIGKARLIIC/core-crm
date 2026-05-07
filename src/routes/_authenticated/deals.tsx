import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  DndContext, DragEndEvent, DragOverlay, PointerSensor, useDraggable, useDroppable,
  useSensor, useSensors,
} from "@dnd-kit/core";
import { useCrm } from "@/crm/store";
import { useDetailPanel } from "@/crm/panel-store";
import { PageHeader } from "@/crm/ui/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DEAL_STAGES, type Deal, type DealStage } from "@/crm/types";
import { formatCurrency, formatDate } from "@/crm/format";
import { OwnerAvatar } from "@/crm/ui/OwnerAvatar";
import { RefBadge } from "@/crm/ui/StatusBadge";
import { EmptyState } from "@/crm/ui/EmptyState";
import { Plus, Search, Trash2, Pencil } from "lucide-react";
import { DealFormDialog } from "@/crm/components/DealFormDialog";
import { ConfirmDialog } from "@/crm/ui/ConfirmDialog";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/deals")({
  component: DealsPage,
});

function DealsPage() {
  const data = useCrm((s) => s.data);
  const moveDeal = useCrm((s) => s.moveDeal);
  const deleteDeal = useCrm((s) => s.deleteDeal);
  const openPanel = useDetailPanel((s) => s.open);

  const [q, setQ] = useState("");
  const [owner, setOwner] = useState("all");
  const [stageFilter, setStageFilter] = useState("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Deal | null>(null);
  const [deleting, setDeleting] = useState<Deal | null>(null);
  const [defaultStage, setDefaultStage] = useState<DealStage | undefined>();
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return data.deals.filter((d) => {
      if (owner !== "all" && d.assignedUserId !== owner) return false;
      if (stageFilter !== "all" && d.stage !== stageFilter) return false;
      if (needle && !d.name.toLowerCase().includes(needle)) return false;
      return true;
    });
  }, [data.deals, q, owner, stageFilter]);

  const dealsByStage = (stage: DealStage) => filtered.filter((d) => d.stage === stage);
  const activeDeal = activeId ? data.deals.find((d) => d.id === activeId) : null;

  const onDragEnd = (e: DragEndEvent) => {
    setActiveId(null);
    const overId = e.over?.id as string | undefined;
    const dealId = e.active.id as string;
    if (!overId) return;
    const stage = overId as DealStage;
    if (!DEAL_STAGES.includes(stage)) return;
    const deal = data.deals.find((d) => d.id === dealId);
    if (deal && deal.stage !== stage) {
      moveDeal(dealId, stage);
      toast.success(`Deal moved to ${stage}`);
    }
  };

  return (
    <div>
      <PageHeader
        title="Deals Pipeline"
        actions={
          <Button size="sm" onClick={() => { setEditing(null); setDefaultStage(undefined); setFormOpen(true); }}>
            <Plus className="h-3.5 w-3.5 mr-1" /> Add deal
          </Button>
        }
      />
      <div className="flex flex-wrap gap-2 mb-3">
        <div className="relative">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search deals…" className="pl-7 h-8 w-64 text-sm" />
        </div>
        <Select value={owner} onValueChange={setOwner}>
          <SelectTrigger className="h-8 w-44 text-sm"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All owners</SelectItem>
            {data.users.map((u) => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={stageFilter} onValueChange={setStageFilter}>
          <SelectTrigger className="h-8 w-44 text-sm"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All stages</SelectItem>
            {DEAL_STAGES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <DndContext
        sensors={sensors}
        onDragStart={(e) => setActiveId(e.active.id as string)}
        onDragEnd={onDragEnd}
        onDragCancel={() => setActiveId(null)}
      >
        <div className="flex gap-3 overflow-x-auto pb-3">
          {DEAL_STAGES.map((stage) => {
            const stageDeals = dealsByStage(stage);
            const total = stageDeals.reduce((s, d) => s + d.value, 0);
            return (
              <Column
                key={stage}
                stage={stage}
                count={stageDeals.length}
                total={total}
                onAdd={() => { setEditing(null); setDefaultStage(stage); setFormOpen(true); }}
              >
                {stageDeals.length === 0 ? (
                  <div className="p-2"><EmptyState title="No deals" /></div>
                ) : (
                  stageDeals.map((d) => (
                    <DealCard key={d.id} deal={d}
                      onClick={() => openPanel("deal", d.id)}
                      onEdit={() => { setEditing(d); setFormOpen(true); }}
                      onDelete={() => setDeleting(d)}
                    />
                  ))
                )}
              </Column>
            );
          })}
        </div>
        <DragOverlay>
          {activeDeal && <DealCardInner deal={activeDeal} dragging />}
        </DragOverlay>
      </DndContext>

      <DealFormDialog open={formOpen} onOpenChange={setFormOpen} deal={editing} defaultStage={defaultStage} />
      <ConfirmDialog
        open={!!deleting} onOpenChange={(v) => !v && setDeleting(null)}
        title={`Delete deal "${deleting?.name}"?`}
        description={<p className="text-sm text-muted-foreground">Linked notes and activities will be removed. Tasks will be unlinked.</p>}
        onConfirm={() => { if (deleting) { deleteDeal(deleting.id); toast.success("Deal deleted"); } setDeleting(null); }}
      />
    </div>
  );
}

function Column({ stage, count, total, onAdd, children }: { stage: DealStage; count: number; total: number; onAdd: () => void; children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  return (
    <div ref={setNodeRef} className={`w-72 shrink-0 bg-muted/40 border rounded-md flex flex-col ${isOver ? "ring-2 ring-slate-400" : ""}`}>
      <div className="px-3 py-2 border-b flex items-center justify-between">
        <div>
          <div className="text-xs font-medium text-foreground">{stage}</div>
          <div className="text-[11px] text-muted-foreground">{count} · {formatCurrency(total)}</div>
        </div>
        <Button size="icon" variant="ghost" className="h-6 w-6" onClick={onAdd}><Plus className="h-3.5 w-3.5" /></Button>
      </div>
      <div className="p-2 space-y-2 flex-1 min-h-[120px]">{children}</div>
    </div>
  );
}

function DealCard({ deal, onClick, onEdit, onDelete }: { deal: Deal; onClick: () => void; onEdit: () => void; onDelete: () => void }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: deal.id });
  const style = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined;
  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={onClick}
      className={`bg-card border rounded p-2.5 cursor-pointer hover:border-slate-300 ${isDragging ? "opacity-40" : ""}`}
    >
      <DealCardInner deal={deal} onEdit={onEdit} onDelete={onDelete} />
    </div>
  );
}

function DealCardInner({ deal, dragging, onEdit, onDelete }: { deal: Deal; dragging?: boolean; onEdit?: () => void; onDelete?: () => void }) {
  const data = useCrm((s) => s.data);
  const company = deal.companyId ? data.companies.find((c) => c.id === deal.companyId) : null;
  const contact = deal.contactId ? data.contacts.find((c) => c.id === deal.contactId) : null;
  const owner = data.users.find((u) => u.id === deal.assignedUserId);
  return (
    <div className={dragging ? "bg-card border rounded p-2.5 shadow-md" : ""}>
      <div className="flex items-center justify-between gap-2 mb-0.5">
        <RefBadge refId={deal.ref} />
        <span className="text-xs font-medium">{formatCurrency(deal.value)}</span>
      </div>
      <div className="text-sm font-medium leading-tight">{deal.name}</div>
      <div className="text-xs text-muted-foreground mt-1">{company?.name ?? "—"}{contact ? ` · ${contact.name}` : ""}</div>
      <div className="flex items-center justify-between mt-2">
        <span className="text-[11px] text-muted-foreground">{deal.expectedCloseDate ? `Close ${formatDate(deal.expectedCloseDate)}` : "No close date"}</span>
        <div className="flex items-center gap-1">
          {onEdit && (
            <Button size="icon" variant="ghost" className="h-6 w-6" onClick={(e) => { e.stopPropagation(); onEdit(); }}>
              <Pencil className="h-3 w-3" />
            </Button>
          )}
          {onDelete && (
            <Button size="icon" variant="ghost" className="h-6 w-6" onClick={(e) => { e.stopPropagation(); onDelete(); }}>
              <Trash2 className="h-3 w-3 text-rose-600" />
            </Button>
          )}
          <OwnerAvatar user={owner} size={20} />
        </div>
      </div>
    </div>
  );
}
