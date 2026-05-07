import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useCrm, getLastActivityAt, getNextTask, getOwnersForContact, describeLinks } from "@/crm/store";
import { useDetailPanel } from "@/crm/panel-store";
import { PageHeader } from "@/crm/ui/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Contact } from "@/crm/types";
import { RefBadge } from "@/crm/ui/StatusBadge";
import { OwnerAvatar } from "@/crm/ui/OwnerAvatar";
import { formatDate, formatRelative } from "@/crm/format";
import { EmptyState } from "@/crm/ui/EmptyState";
import { ContactFormDialog } from "@/crm/components/ContactFormDialog";
import { ConfirmDialog } from "@/crm/ui/ConfirmDialog";
import { Plus, Pencil, Trash2, Search } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/contacts")({
  component: ContactsPage,
});

function ContactsPage() {
  const data = useCrm((s) => s.data);
  const del = useCrm((s) => s.deleteContact);
  const open = useDetailPanel((s) => s.open);
  const [q, setQ] = useState("");
  const [companyId, setCompanyId] = useState("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);
  const [deleting, setDeleting] = useState<Contact | null>(null);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return data.contacts.filter((c) => {
      if (companyId !== "all" && c.companyId !== companyId) return false;
      if (needle && !`${c.name} ${c.email}`.toLowerCase().includes(needle)) return false;
      return true;
    });
  }, [data.contacts, q, companyId]);

  return (
    <div>
      <PageHeader
        title="Contacts"
        actions={<Button size="sm" onClick={() => { setEditing(null); setFormOpen(true); }}><Plus className="h-3.5 w-3.5 mr-1" /> Add contact</Button>}
      />
      <div className="flex flex-wrap gap-2 mb-3">
        <div className="relative">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search contacts…" className="pl-7 h-8 w-64 text-sm" />
        </div>
        <Select value={companyId} onValueChange={setCompanyId}>
          <SelectTrigger className="h-8 w-48 text-sm"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All companies</SelectItem>
            {data.companies.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="bg-card border rounded-md overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-6"><EmptyState title="No contacts found" description="Try a different filter or add a new contact." /></div>
        ) : (
          <div className="overflow-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-muted-foreground text-xs">
                <tr className="text-left">
                  <Th>Ref</Th><Th>Name</Th><Th>Email</Th><Th>Phone</Th><Th>Company</Th>
                  <Th>Position</Th><Th>Owners</Th><Th>Last activity</Th><Th>Next task</Th><Th>Created</Th><Th></Th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => {
                  const company = c.companyId ? data.companies.find((co) => co.id === c.companyId) : null;
                  const owners = getOwnersForContact(data, c.id).map((id) => data.users.find((u) => u.id === id)).filter(Boolean);
                  const next = getNextTask(data, "contact", c.id);
                  const last = getLastActivityAt(data, "contact", c.id);
                  return (
                    <tr key={c.id} className="border-t hover:bg-muted/30 cursor-pointer" onClick={() => open("contact", c.id)}>
                      <Td><RefBadge refId={c.ref} /></Td>
                      <Td className="font-medium">{c.name}</Td>
                      <Td className="text-muted-foreground">{c.email}</Td>
                      <Td className="text-muted-foreground">{c.phone ?? "—"}</Td>
                      <Td>{company?.name ?? "—"}</Td>
                      <Td className="text-muted-foreground">{c.position ?? "—"}</Td>
                      <Td><div className="flex -space-x-1.5">{owners.map((u) => <OwnerAvatar key={u!.id} user={u} />)}</div></Td>
                      <Td className="text-muted-foreground text-xs">{formatRelative(last)}</Td>
                      <Td className="text-xs">{next ? `${next.title} · ${formatDate(next.dueDate)}` : <span className="text-muted-foreground">—</span>}</Td>
                      <Td className="text-muted-foreground text-xs">{formatDate(c.createdAt)}</Td>
                      <Td onClick={(e) => e.stopPropagation()}>
                        <div className="flex gap-1">
                          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => { setEditing(c); setFormOpen(true); }}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setDeleting(c)}>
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

      <ContactFormDialog open={formOpen} onOpenChange={setFormOpen} contact={editing} />
      <ConfirmDialog
        open={!!deleting} onOpenChange={(v) => !v && setDeleting(null)}
        title={`Delete contact "${deleting?.name}"?`}
        description={deleting && (
          <DeleteWarning data={data} type="contact" id={deleting.id} />
        )}
        onConfirm={() => { if (deleting) { del(deleting.id); toast.success("Contact deleted"); } setDeleting(null); }}
      />
    </div>
  );
}

function DeleteWarning({ data, type, id }: { data: any; type: any; id: string }) {
  const c = describeLinks(data, type, id);
  const items = [
    c.deals && `${c.deals} deal(s) will be unlinked`,
    c.tasks && `${c.tasks} task(s) will be unlinked`,
    c.notes && `${c.notes} note(s) will be removed`,
    c.activities && `${c.activities} activity entries will be removed`,
  ].filter(Boolean);
  if (!items.length) return <p className="text-sm text-muted-foreground">This action cannot be undone.</p>;
  return (
    <div className="text-sm text-muted-foreground">
      <p className="mb-1">This record has linked data:</p>
      <ul className="list-disc pl-5 space-y-0.5">{items.map((t, i) => <li key={i}>{t}</li>)}</ul>
    </div>
  );
}

function Th({ children }: { children?: React.ReactNode }) { return <th className="px-3 py-2 font-medium whitespace-nowrap">{children}</th>; }
function Td({ children, className = "", onClick }: { children?: React.ReactNode; className?: string; onClick?: (e: React.MouseEvent) => void }) {
  return <td className={`px-3 py-2 ${className}`} onClick={onClick}>{children}</td>;
}
