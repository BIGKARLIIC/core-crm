import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCrm } from "@/crm/store";
import { LEAD_SOURCES, LEAD_STATUSES, type Lead } from "@/crm/types";
import { useEffect, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";

const schema = z.object({
  name: z.string().trim().min(1, "Name required").max(120),
  email: z.string().trim().email("Invalid email").max(255),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  companyName: z.string().trim().max(120).optional().or(z.literal("")),
  status: z.enum(LEAD_STATUSES as [string, ...string[]]),
  source: z.enum(LEAD_SOURCES as unknown as [string, ...string[]]),
  assignedUserId: z.string().min(1),
});

export function LeadFormDialog({
  open, onOpenChange, lead,
}: { open: boolean; onOpenChange: (v: boolean) => void; lead?: Lead | null }) {
  const data = useCrm((s) => s.data);
  const addLead = useCrm((s) => s.addLead);
  const updateLead = useCrm((s) => s.updateLead);
  const [form, setForm] = useState({
    name: "", email: "", phone: "", companyName: "",
    status: "New", source: "Website", assignedUserId: data.users[0]?.id ?? "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (open) {
      setErrors({});
      if (lead) {
        setForm({
          name: lead.name, email: lead.email, phone: lead.phone ?? "",
          companyName: lead.companyName ?? "", status: lead.status,
          source: lead.source, assignedUserId: lead.assignedUserId,
        });
      } else {
        setForm({ name: "", email: "", phone: "", companyName: "", status: "New", source: "Website", assignedUserId: data.users[0]?.id ?? "" });
      }
    }
  }, [open, lead, data.users]);

  const submit = () => {
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      parsed.error.issues.forEach((i) => { errs[i.path[0] as string] = i.message; });
      setErrors(errs);
      return;
    }
    if (lead) {
      updateLead(lead.id, parsed.data as Partial<Lead>);
      toast.success("Lead updated");
    } else {
      addLead(parsed.data as any);
      toast.success("Lead created");
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>{lead ? "Edit lead" : "Add lead"}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <Field label="Name *" error={errors.name}>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Email *" error={errors.email}>
              <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </Field>
            <Field label="Phone">
              <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </Field>
          </div>
          <Field label="Company">
            <Input value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
          </Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Status">
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{LEAD_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <Field label="Source">
              <Select value={form.source} onValueChange={(v) => setForm({ ...form, source: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{LEAD_SOURCES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <Field label="Owner">
              <Select value={form.assignedUserId} onValueChange={(v) => setForm({ ...form, assignedUserId: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{data.users.map((u) => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit}>{lead ? "Save" : "Create"}</Button>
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
