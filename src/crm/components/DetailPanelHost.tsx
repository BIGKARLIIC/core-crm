import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useDetailPanel } from "@/crm/panel-store";
import { useCrm, getLastActivityAt, getNextTask, getOwnersForCompany, getOwnersForContact } from "@/crm/store";
import { Timeline } from "./Timeline";
import { StatusBadge, RefBadge } from "@/crm/ui/StatusBadge";
import { OwnerAvatar } from "@/crm/ui/OwnerAvatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDate, formatRelative } from "@/crm/format";
import type { RelatedType } from "@/crm/types";
import { useState } from "react";
import { ConvertLeadDialog } from "./ConvertLeadDialog";

export function DetailPanelHost() {
  const { type, id, close } = useDetailPanel();
  const open = !!(type && id);
  return (
    <Sheet open={open} onOpenChange={(v) => { if (!v) close(); }}>
      <SheetContent className="w-full sm:max-w-xl p-0 overflow-y-auto">
        {open && type && id && <PanelBody type={type} id={id} />}
      </SheetContent>
    </Sheet>
  );
}

function PanelBody({ type, id }: { type: RelatedType; id: string }) {
  const data = useCrm((s) => s.data);
  if (type === "lead") {
    const lead = data.leads.find((l) => l.id === id);
    if (!lead) return <Empty />;
    return <LeadPanel id={id} />;
  }
  if (type === "contact") {
    const c = data.contacts.find((x) => x.id === id);
    if (!c) return <Empty />;
    return <ContactPanel id={id} />;
  }
  if (type === "company") {
    const c = data.companies.find((x) => x.id === id);
    if (!c) return <Empty />;
    return <CompanyPanel id={id} />;
  }
  if (type === "deal") {
    const d = data.deals.find((x) => x.id === id);
    if (!d) return <Empty />;
    return <DealPanel id={id} />;
  }
  return <Empty />;
}

function Empty() {
  return <div className="p-6 text-sm text-muted-foreground">Record not found.</div>;
}

function PanelHeader({ ref, title, subtitle, badge, owner }: { ref: string; title: string; subtitle?: string; badge?: React.ReactNode; owner?: React.ReactNode }) {
  return (
    <SheetHeader className="px-5 py-4 border-b space-y-1">
      <div className="flex items-center gap-2"><RefBadge refId={ref} />{badge}</div>
      <SheetTitle className="text-base">{title}</SheetTitle>
      <div className="flex items-center justify-between gap-2">
        {subtitle && <div className="text-xs text-muted-foreground">{subtitle}</div>}
        {owner}
      </div>
    </SheetHeader>
  );
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid grid-cols-3 gap-3 py-1.5 text-sm">
      <div className="text-muted-foreground text-xs">{label}</div>
      <div className="col-span-2">{value ?? "—"}</div>
    </div>
  );
}

function LeadPanel({ id }: { id: string }) {
  const data = useCrm((s) => s.data);
  const lead = data.leads.find((l) => l.id === id)!;
  const owner = data.users.find((u) => u.id === lead.assignedUserId);
  const next = getNextTask(data, "lead", id);
  const last = getLastActivityAt(data, "lead", id);
  const [convertOpen, setConvertOpen] = useState(false);

  return (
    <>
      <PanelHeader
        ref={lead.ref}
        title={lead.name}
        subtitle={lead.companyName}
        badge={<StatusBadge status={lead.status} />}
        owner={<div className="flex items-center gap-1.5 text-xs text-muted-foreground"><OwnerAvatar user={owner} size={20} /> {owner?.name}</div>}
      />
      <div className="px-5 py-3 border-b">
        <InfoRow label="Email" value={lead.email} />
        <InfoRow label="Phone" value={lead.phone} />
        <InfoRow label="Source" value={lead.source} />
        <InfoRow label="Company" value={lead.companyName} />
        <InfoRow label="Last activity" value={formatRelative(last)} />
        <InfoRow label="Next task" value={next ? `${next.title} · ${formatDate(next.dueDate)}` : "None"} />
        <InfoRow label="Created" value={formatDate(lead.createdAt)} />
      </div>
      {lead.status !== "Converted" && (
        <div className="px-5 py-3 border-b">
          <Button size="sm" onClick={() => setConvertOpen(true)}>Convert lead</Button>
        </div>
      )}
      <Tabs defaultValue="timeline" className="px-5 py-3">
        <TabsList className="h-8">
          <TabsTrigger value="timeline" className="text-xs">Timeline</TabsTrigger>
        </TabsList>
        <TabsContent value="timeline" className="mt-3">
          <Timeline type="lead" id={id} />
        </TabsContent>
      </Tabs>
      <ConvertLeadDialog open={convertOpen} onOpenChange={setConvertOpen} leadId={id} />
    </>
  );
}

function ContactPanel({ id }: { id: string }) {
  const data = useCrm((s) => s.data);
  const c = data.contacts.find((x) => x.id === id)!;
  const company = c.companyId ? data.companies.find((co) => co.id === c.companyId) : null;
  const deals = data.deals.filter((d) => d.contactId === id);
  const ownerIds = getOwnersForContact(data, id);
  const next = getNextTask(data, "contact", id);
  const last = getLastActivityAt(data, "contact", id);

  return (
    <>
      <PanelHeader
        ref={c.ref}
        title={c.name}
        subtitle={c.position}
        owner={
          <div className="flex -space-x-1.5">
            {ownerIds.map((uid) => <OwnerAvatar key={uid} user={data.users.find((u) => u.id === uid)} size={20} />)}
          </div>
        }
      />
      <div className="px-5 py-3 border-b">
        <InfoRow label="Email" value={c.email} />
        <InfoRow label="Phone" value={c.phone} />
        <InfoRow label="Company" value={company?.name} />
        <InfoRow label="Deals" value={deals.length ? deals.map((d) => d.name).join(", ") : "—"} />
        <InfoRow label="Last activity" value={formatRelative(last)} />
        <InfoRow label="Next task" value={next ? `${next.title} · ${formatDate(next.dueDate)}` : "None"} />
        <InfoRow label="Created" value={formatDate(c.createdAt)} />
      </div>
      <div className="px-5 py-3"><Timeline type="contact" id={id} /></div>
    </>
  );
}

function CompanyPanel({ id }: { id: string }) {
  const data = useCrm((s) => s.data);
  const c = data.companies.find((x) => x.id === id)!;
  const contacts = data.contacts.filter((ct) => ct.companyId === id);
  const deals = data.deals.filter((d) => d.companyId === id);
  const ownerIds = getOwnersForCompany(data, id);
  const next = getNextTask(data, "company", id);
  const last = getLastActivityAt(data, "company", id);

  return (
    <>
      <PanelHeader
        ref={c.ref}
        title={c.name}
        subtitle={c.industry}
        owner={
          <div className="flex -space-x-1.5">
            {ownerIds.map((uid) => <OwnerAvatar key={uid} user={data.users.find((u) => u.id === uid)} size={20} />)}
          </div>
        }
      />
      <div className="px-5 py-3 border-b">
        <InfoRow label="Website" value={c.website} />
        <InfoRow label="Industry" value={c.industry} />
        <InfoRow label="Size" value={c.size} />
        <InfoRow label="Contacts" value={contacts.length ? contacts.map((ct) => ct.name).join(", ") : "—"} />
        <InfoRow label="Deals" value={deals.length ? `${deals.length} · ${formatCurrency(deals.reduce((s, d) => s + d.value, 0))}` : "—"} />
        <InfoRow label="Last activity" value={formatRelative(last)} />
        <InfoRow label="Next task" value={next ? `${next.title} · ${formatDate(next.dueDate)}` : "None"} />
        <InfoRow label="Created" value={formatDate(c.createdAt)} />
      </div>
      <div className="px-5 py-3"><Timeline type="company" id={id} /></div>
    </>
  );
}

function DealPanel({ id }: { id: string }) {
  const data = useCrm((s) => s.data);
  const d = data.deals.find((x) => x.id === id)!;
  const company = d.companyId ? data.companies.find((c) => c.id === d.companyId) : null;
  const contact = d.contactId ? data.contacts.find((c) => c.id === d.contactId) : null;
  const owner = data.users.find((u) => u.id === d.assignedUserId);
  const next = getNextTask(data, "deal", id);
  const last = getLastActivityAt(data, "deal", id);

  return (
    <>
      <PanelHeader
        ref={d.ref}
        title={d.name}
        subtitle={company?.name}
        badge={<StatusBadge status={d.stage} />}
        owner={<div className="flex items-center gap-1.5 text-xs text-muted-foreground"><OwnerAvatar user={owner} size={20} /> {owner?.name}</div>}
      />
      <div className="px-5 py-3 border-b">
        <InfoRow label="Value" value={<span className="font-medium">{formatCurrency(d.value)}</span>} />
        <InfoRow label="Stage" value={d.stage} />
        <InfoRow label="Company" value={company?.name} />
        <InfoRow label="Contact" value={contact?.name} />
        <InfoRow label="Expected close" value={formatDate(d.expectedCloseDate)} />
        <InfoRow label="Last activity" value={formatRelative(last)} />
        <InfoRow label="Next task" value={next ? `${next.title} · ${formatDate(next.dueDate)}` : "None"} />
        <InfoRow label="Created" value={formatDate(d.createdAt)} />
      </div>
      <div className="px-5 py-3"><Timeline type="deal" id={id} /></div>
    </>
  );
}
