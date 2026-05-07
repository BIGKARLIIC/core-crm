import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCrm } from "@/crm/store";
import { DEAL_STAGES, type Deal, type DealStage } from "@/crm/types";
import { useEffect, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";

const schema = z.object({
  name: z.string().trim().min(1, "Name required").max(120),
  value: z.number({ invalid_type_error: "Value must be a number" }).min(0, "Must be ≥ 0"),
  stage: z.enum(DEAL_STAGES as [string, ...string[]]),
  expectedCloseDate: z.string().refine((s) => !s || !isNaN(new Date(s).getTime()), "Invalid date").optional().or(z.literal("")),
  companyId: z.string().nullable(),
  contactId: z.string().nullable(),
  assignedUserId: z.string().min(1),
});

export function DealFormDialog({
  open, onOpenChange, deal, defaultStage,
}: { open: boolean; onOpenChange: (v: boolean) => void; deal?: Deal | null; defaultStage?: DealStage }) {
  const data = useCrm((s) => s.data);
  const add = useCrm((s) => s.addDeal);
  const update = useCrm((s) => s.updateDeal);
  const [form, setForm] = useState({
    name: "", value: "0", stage: "New" as DealStage, expectedCloseDate: "",
    companyId: "", contactId: "", assignedUserId: data.users[0]?.id ?? "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (open) {
      setErrors({});
      if (deal) {
        setForm({
          name: deal.name, value: String(deal.value), stage: deal.stage,
          expectedCloseDate: deal.expectedCloseDate ? deal.expectedCloseDate.slice(0, 10) : "",
          companyId: deal.companyId ?? "", contactId: deal.contactId ?? "",
          assignedUserId: deal.assignedUserId,
        });
      } else {
        setForm({ name: "", value: "0", stage: defaultStage ?? "New", expectedCloseDate: "", companyId: "", contactId: "", assignedUserId: data.users[0]?.id ?? "" });
      }
    }
  }, [open, deal, defaultStage, data.users]);

  const submit = () => {
    const payload = {
      ...form,
      value: Number(form.value),
      companyId: form.companyId || null,
      contactId: form.contactId || null,
      expectedCloseDate: form.expectedCloseDate ? new Date(form.expectedCloseDate).toISOString() : "",
    };
    const parsed = schema.safeParse(payload);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      parsed.error.issues.forEach((i) => { errs[i.path[0] as string] = i.message; });
      setErrors(errs);
      return;
    }
    const data2 = { ...parsed.data, expectedCloseDate: parsed.data.expectedCloseDate || undefined };
    if (deal) { update(deal.id, data2 as Partial<Deal>); toast.success("Deal updated"); }
    else { add(data2 as any); toast.success("Deal created"); }
    onOpenChange(false);
  };

  const filteredContacts = form.companyId
    ? data.contacts.filter((c) => c.companyId === form.companyId)
    : data.contacts;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>{deal ? "Edit deal" : "Add deal"}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <Field label="Deal name *" error={errors.name}>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Value (€) *" error={errors.value}>
              <Input type="number" min="0" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} />
            </Field>
            <Field label="Stage">
              <Select value={form.stage} onValueChange={(v) => setForm({ ...form, stage: v as DealStage })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{DEAL_STAGES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Company">
              <Select value={form.companyId || "none"} onValueChange={(v) => setForm({ ...form, companyId: v === "none" ? "" : v, contactId: "" })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">— None —</SelectItem>
                  {data.companies.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Contact">
              <Select value={form.contactId || "none"} onValueChange={(v) => setForm({ ...form, contactId: v === "none" ? "" : v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">— None —</SelectItem>
                  {filteredContacts.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Expected close date" error={errors.expectedCloseDate}>
              <Input type="date" value={form.expectedCloseDate} onChange={(e) => setForm({ ...form, expectedCloseDate: e.target.value })} />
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
          <Button onClick={submit}>{deal ? "Save" : "Create"}</Button>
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
