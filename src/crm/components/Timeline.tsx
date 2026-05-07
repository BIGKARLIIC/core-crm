import { useMemo, useState } from "react";
import { useCrm } from "@/crm/store";
import type { RelatedType } from "@/crm/types";
import { formatRelative } from "@/crm/format";
import {
  CheckCircle2, Circle, FileText, MessageSquare, Plus,
  ArrowRightCircle, Building2, UserPlus, Briefcase,
} from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/crm/ui/EmptyState";
import { toast } from "sonner";

export function Timeline({ type, id }: { type: RelatedType; id: string }) {
  const data = useCrm((s) => s.data);
  const addNote = useCrm((s) => s.addNote);
  const [content, setContent] = useState("");

  const items = useMemo(() => {
    const acts = data.activities
      .filter((a) => a.relatedType === type && a.relatedId === id)
      .map((a) => ({ kind: "activity" as const, at: a.createdAt, id: a.id, type: a.type, message: a.message, userId: a.createdByUserId }));
    const notes = data.notes
      .filter((n) => n.relatedType === type && n.relatedId === id)
      .map((n) => ({ kind: "note" as const, at: n.createdAt, id: n.id, content: n.content, userId: n.createdByUserId }));
    const tasks = data.tasks
      .filter((t) => t.relatedType === type && t.relatedId === id)
      .map((t) => ({ kind: "task" as const, at: t.updatedAt, id: t.id, title: t.title, status: t.status, userId: t.assignedUserId }));
    return [...acts, ...notes, ...tasks].sort((a, b) => (a.at < b.at ? 1 : -1));
  }, [data, type, id]);

  const addNoteSubmit = () => {
    const v = content.trim();
    if (!v) return;
    addNote({ content: v, relatedType: type, relatedId: id });
    setContent("");
    toast.success("Note added");
  };

  const userName = (uid: string) => data.users.find((u) => u.id === uid)?.name ?? "—";

  return (
    <div className="space-y-3">
      <div className="border rounded-md p-2 bg-muted/30">
        <Textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Add a note…"
          className="min-h-[60px] text-sm bg-card"
        />
        <div className="flex justify-end mt-2">
          <Button size="sm" onClick={addNoteSubmit} disabled={!content.trim()}>
            <Plus className="h-3.5 w-3.5 mr-1" /> Add note
          </Button>
        </div>
      </div>
      {items.length === 0 ? (
        <EmptyState title="No activity yet" description="Notes, tasks, and changes will appear here." />
      ) : (
        <ol className="relative border-l ml-2.5 space-y-3">
          {items.map((it) => (
            <li key={`${it.kind}-${it.id}`} className="pl-4 relative">
              <span className="absolute -left-[7px] top-1 h-3 w-3 rounded-full bg-card border-2 border-slate-300" />
              <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Icon kind={it.kind} extra={"type" in it ? it.type : undefined} />
                <span>{userName(it.userId)}</span>
                <span>·</span>
                <span>{formatRelative(it.at)}</span>
              </div>
              <div className="text-sm mt-0.5">
                {it.kind === "note" && <p className="whitespace-pre-wrap">{it.content}</p>}
                {it.kind === "activity" && <p>{it.message}</p>}
                {it.kind === "task" && (
                  <p className="flex items-center gap-1.5">
                    {it.status === "Completed" ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> : <Circle className="h-3.5 w-3.5 text-slate-400" />}
                    Task: {it.title} <span className="text-xs text-muted-foreground">({it.status})</span>
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function Icon({ kind, extra }: { kind: string; extra?: string }) {
  if (kind === "note") return <MessageSquare className="h-3.5 w-3.5" />;
  if (kind === "task") return <FileText className="h-3.5 w-3.5" />;
  if (extra === "lead_converted") return <ArrowRightCircle className="h-3.5 w-3.5" />;
  if (extra === "company_created") return <Building2 className="h-3.5 w-3.5" />;
  if (extra === "contact_created") return <UserPlus className="h-3.5 w-3.5" />;
  if (extra === "deal_created" || extra === "deal_stage_changed") return <Briefcase className="h-3.5 w-3.5" />;
  return <FileText className="h-3.5 w-3.5" />;
}
