import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCrm } from "@/crm/store";
import { useDetailPanel } from "@/crm/panel-store";
import { DEAL_STAGES } from "@/crm/types";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export function ConvertLeadDialog({
  open, onOpenChange, leadId,
}: { open: boolean; onOpenChange: (v: boolean) => void; leadId: string }) {
  const data = useCrm((s) => s.data);
  const lead = data.leads.find((l) => l.id === leadId);
  const convert = useCrm((s) => s.convertLead);
  const openPanel = useDetailPanel((s) => s.open);

  const [createDeal, setCreateDeal] = useState(true);
  const [dealName, setDealName] = useState("");
  const [dealValue, setDealValue] = useState("0");
  const [dealStage, setDealStage] = useState<typeof DEAL_STAGES[number]>("New");
  const [error, setError] = useState("");

  useEffect(() => {
    if (open && lead) {
      setDealName(`${lead.companyName ?? lead.name} Deal`);
      setDealValue("0");
      setDealStage("New");
      setError("");
    }
  }, [open, lead]);

  if (!lead) return null;

  const submit = () => {
    const value = Number(dealValue);
    if (createDeal && (isNaN(value) || value < 0)) {
      setError("Deal value must be a number ≥ 0");
      return;
    }
    const result = convert(leadId, {
      createDeal,
      dealName,
      dealValue: value,
      dealStage,
    });
    toast.success(`Lead converted${result.deal ? " — deal created" : ""}`);
    onOpenChange(false);
    if (result.deal) openPanel("deal", result.deal.id);
    else openPanel("contact", result.contact.id);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Convert lead</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm">
          <p className="text-muted-foreground">
            Will create a Contact for <strong>{lead.name}</strong>
            {lead.companyName ? <> and Company <strong>{lead.companyName}</strong></> : null}.
            Existing records will be reused if found.
          </p>
          <label className="flex items-center gap-2 cursor-pointer">
            <Checkbox checked={createDeal} onCheckedChange={(v) => setCreateDeal(!!v)} />
            <span>Also create a deal</span>
          </label>
          {createDeal && (
            <div className="space-y-3 pl-6">
              <div>
                <Label htmlFor="dealName" className="text-xs">Deal name</Label>
                <Input id="dealName" value={dealName} onChange={(e) => setDealName(e.target.value)} className="mt-1" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="dealValue" className="text-xs">Value (€)</Label>
                  <Input id="dealValue" type="number" min="0" value={dealValue} onChange={(e) => setDealValue(e.target.value)} className="mt-1" />
                </div>
                <div>
                  <Label className="text-xs">Stage</Label>
                  <Select value={dealStage} onValueChange={(v) => setDealStage(v as any)}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {DEAL_STAGES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              {error && <p className="text-xs text-rose-600">{error}</p>}
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit}>Convert</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
