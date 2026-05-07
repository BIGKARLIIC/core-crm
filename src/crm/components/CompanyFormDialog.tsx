import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCrm } from "@/crm/store";
import type { Company } from "@/crm/types";
import { useEffect, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";

const schema = z.object({
  name: z.string().trim().min(1, "Name required").max(120),
  website: z.string().trim().max(200).optional().or(z.literal("")),
  industry: z.string().trim().max(80).optional().or(z.literal("")),
  size: z.string().trim().max(40).optional().or(z.literal("")),
});

export function CompanyFormDialog({
  open, onOpenChange, company,
}: { open: boolean; onOpenChange: (v: boolean) => void; company?: Company | null }) {
  const add = useCrm((s) => s.addCompany);
  const update = useCrm((s) => s.updateCompany);
  const [form, setForm] = useState({ name: "", website: "", industry: "", size: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (open) {
      setErrors({});
      if (company) setForm({ name: company.name, website: company.website ?? "", industry: company.industry ?? "", size: company.size ?? "" });
      else setForm({ name: "", website: "", industry: "", size: "" });
    }
  }, [open, company]);

  const submit = () => {
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      parsed.error.issues.forEach((i) => { errs[i.path[0] as string] = i.message; });
      setErrors(errs);
      return;
    }
    if (company) { update(company.id, parsed.data as Partial<Company>); toast.success("Company updated"); }
    else { add({ ...parsed.data, contactPersonId: null } as any); toast.success("Company created"); }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>{company ? "Edit company" : "Add company"}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <Field label="Name *" error={errors.name}>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Website">
              <Input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
            </Field>
            <Field label="Industry">
              <Input value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} />
            </Field>
          </div>
          <Field label="Size (e.g. 10-50)">
            <Input value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value })} />
          </Field>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit}>{company ? "Save" : "Create"}</Button>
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
