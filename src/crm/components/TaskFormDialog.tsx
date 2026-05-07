import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCrm } from "@/crm/store";
import { TASK_PRIORITIES, type RelatedType, type Task } from "@/crm/types";
import { useEffect, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";

const schema = z.object({
  title: z.string().trim().min(1, "Title required").max(160),
  dueDate: z.string().refine((s) => !s || !isNaN(new Date(s).getTime()), "Invalid date").optional().or(z.literal("")),
  priority: z.enum(TASK_PRIORITIES as [string, ...string[]]),
  assignedUserId: z.string().min(1),
  relatedType: z.string().nullable(),
  relatedId: z.string().nullable(),
});

export function TaskFormDialog({
  open, onOpenChange, task, defaults,
}: {
  open: boolean; onOpenChange: (v: boolean) => void;
  task?: Task | null;
  defaults?: { relatedType?: RelatedType; relatedId?: string };
}) {
  const data = useCrm((s) => s.data);
  const add = useCrm((s) => s.addTask);
  const update = useCrm((s) => s.updateTask);
  const [form, setForm] = useState({
    title: "", dueDate: "", priority: "Medium",
    assignedUserId: data.users[0]?.id ?? "",
    relatedType: "" as RelatedType | "", relatedId: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (open) {
      setErrors({});
      if (task) {
        setForm({
          title: task.title,
          dueDate: task.dueDate ? task.dueDate.slice(0, 10) : "",
          priority: task.priority,
          assignedUserId: task.assignedUserId,
          relatedType: (task.relatedType ?? "") as any,
          relatedId: task.relatedId ?? "",
        });
      } else {
        setForm({
          title: "", dueDate: "", priority: "Medium",
          assignedUserId: data.users[0]?.id ?? "",
          relatedType: defaults?.relatedType ?? "",
          relatedId: defaults?.relatedId ?? "",
        });
      }
    }
  }, [open, task, defaults, data.users]);

  const relatedOptions = (() => {
    if (!form.relatedType) return [];
    if (form.relatedType === "lead") return data.leads.map((l) => ({ id: l.id, name: l.name }));
    if (form.relatedType === "contact") return data.contacts.map((c) => ({ id: c.id, name: c.name }));
    if (form.relatedType === "company") return data.companies.map((c) => ({ id: c.id, name: c.name }));
    if (form.relatedType === "deal") return data.deals.map((d) => ({ id: d.id, name: d.name }));
    return [];
  })();

  const submit = () => {
    const parsed = schema.safeParse({
      ...form,
      relatedType: form.relatedType || null,
      relatedId: form.relatedId || null,
    });
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      parsed.error.issues.forEach((i) => { errs[i.path[0] as string] = i.message; });
      setErrors(errs);
      return;
    }
    const payload = {
      ...parsed.data,
      dueDate: parsed.data.dueDate ? new Date(parsed.data.dueDate).toISOString() : undefined,
      status: task?.status ?? "Pending",
    };
    if (task) { update(task.id, payload as Partial<Task>); toast.success("Task updated"); }
    else { add(payload as any); toast.success("Task created"); }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>{task ? "Edit task" : "Add task"}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <Field label="Title *" error={errors.title}>
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Due date" error={errors.dueDate}>
              <Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
            </Field>
            <Field label="Priority">
              <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{TASK_PRIORITIES.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <Field label="Owner">
              <Select value={form.assignedUserId} onValueChange={(v) => setForm({ ...form, assignedUserId: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{data.users.map((u) => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Related type">
              <Select value={form.relatedType || "none"} onValueChange={(v) => setForm({ ...form, relatedType: (v === "none" ? "" : v) as any, relatedId: "" })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">— None —</SelectItem>
                  <SelectItem value="lead">Lead</SelectItem>
                  <SelectItem value="contact">Contact</SelectItem>
                  <SelectItem value="company">Company</SelectItem>
                  <SelectItem value="deal">Deal</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Related record">
              <Select value={form.relatedId || "none"} onValueChange={(v) => setForm({ ...form, relatedId: v === "none" ? "" : v })} disabled={!form.relatedType}>
                <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">— None —</SelectItem>
                  {relatedOptions.map((o) => <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit}>{task ? "Save" : "Create"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <Label className="text-xs">{label}</Label>
      <div className="mt-1">{children}</div>
      {error && <p className="text-[11px] text-rose-600 mt-1">{error}</p>}
    </div>
  );
}
