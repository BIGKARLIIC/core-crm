import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import {
  LayoutDashboard, Users, UserSquare2, Building2, Kanban, ListTodo,
  History, Settings, LogOut, Search,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useCrm, getCurrentUser, logoutMock } from "@/crm/store";
import { useDetailPanel } from "@/crm/panel-store";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { OwnerAvatar } from "@/crm/ui/OwnerAvatar";
import type { RelatedType } from "@/crm/types";

const NAV = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/leads", label: "Leads", icon: Users },
  { to: "/contacts", label: "Contacts", icon: UserSquare2 },
  { to: "/companies", label: "Companies", icon: Building2 },
  { to: "/deals", label: "Deals Pipeline", icon: Kanban },
  { to: "/tasks", label: "Tasks", icon: ListTodo },
  { to: "/activity", label: "Notes / Activity", icon: History },
  { to: "/settings", label: "Settings", icon: Settings },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const pageTitle = useMemo(() => {
    const item = NAV.find((n) => location.pathname.startsWith(n.to));
    return item?.label ?? "CRM";
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex bg-muted/30">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar title={pageTitle} />
        <main className="flex-1 p-5 overflow-auto">{children}</main>
      </div>
    </div>
  );
}

function Sidebar() {
  const location = useLocation();
  return (
    <aside className="w-56 shrink-0 border-r bg-card flex flex-col">
      <div className="h-12 flex items-center gap-2 px-4 border-b">
        <div className="w-6 h-6 rounded bg-slate-900 text-white flex items-center justify-center text-[11px] font-bold">C</div>
        <span className="font-semibold text-sm">CRM</span>
      </div>
      <nav className="flex-1 p-2 space-y-0.5">
        {NAV.map((item) => {
          const active = location.pathname === item.to || location.pathname.startsWith(item.to + "/");
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm transition-colors ${
                active ? "bg-slate-100 text-slate-900 font-medium" : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="p-3 border-t text-[11px] text-muted-foreground">v1.0 · Mock data</div>
    </aside>
  );
}

function Topbar({ title }: { title: string }) {
  const navigate = useNavigate();
  const user = getCurrentUser();
  return (
    <header className="h-12 border-b bg-card flex items-center px-4 gap-3 shrink-0">
      <h2 className="text-sm font-medium text-foreground min-w-0 truncate">{title}</h2>
      <div className="flex-1 flex justify-center">
        <GlobalSearch />
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger className="outline-none">
          <OwnerAvatar user={user ?? undefined} size={28} />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel>
            <div className="text-sm">{user?.name}</div>
            <div className="text-xs text-muted-foreground font-normal">{user?.email}</div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => navigate({ to: "/settings" })}>
            <Settings className="h-4 w-4 mr-2" /> Settings
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => { logoutMock(); navigate({ to: "/login" }); }}
            className="text-rose-600 focus:text-rose-600"
          >
            <LogOut className="h-4 w-4 mr-2" /> Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}

function GlobalSearch() {
  const data = useCrm((s) => s.data);
  const open = useDetailPanel((s) => s.open);
  const [q, setQ] = useState("");
  const [focus, setFocus] = useState(false);

  const results = useMemo(() => {
    if (!q.trim()) return [];
    const needle = q.toLowerCase();
    const out: Array<{ type: RelatedType; id: string; label: string; sub: string }> = [];
    data.leads.forEach((l) => {
      if (l.name.toLowerCase().includes(needle) || l.email.toLowerCase().includes(needle) || (l.companyName ?? "").toLowerCase().includes(needle))
        out.push({ type: "lead", id: l.id, label: l.name, sub: `Lead · ${l.companyName ?? l.email}` });
    });
    data.contacts.forEach((c) => {
      if (c.name.toLowerCase().includes(needle) || c.email.toLowerCase().includes(needle))
        out.push({ type: "contact", id: c.id, label: c.name, sub: `Contact · ${c.email}` });
    });
    data.companies.forEach((c) => {
      if (c.name.toLowerCase().includes(needle))
        out.push({ type: "company", id: c.id, label: c.name, sub: `Company · ${c.industry ?? ""}` });
    });
    data.deals.forEach((d) => {
      if (d.name.toLowerCase().includes(needle))
        out.push({ type: "deal", id: d.id, label: d.name, sub: `Deal · ${d.stage}` });
    });
    return out.slice(0, 10);
  }, [q, data]);

  // Close on escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setFocus(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="relative w-full max-w-md">
      <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
      <Input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onFocus={() => setFocus(true)}
        onBlur={() => setTimeout(() => setFocus(false), 150)}
        placeholder="Search leads, contacts, companies, deals…"
        className="pl-8 h-8 text-sm"
      />
      {focus && results.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-popover border rounded-md shadow-md z-50 max-h-80 overflow-auto">
          {results.map((r) => (
            <button
              key={`${r.type}-${r.id}`}
              onMouseDown={() => { open(r.type, r.id); setQ(""); setFocus(false); }}
              className="w-full text-left px-3 py-2 hover:bg-muted/60 border-b last:border-b-0"
            >
              <div className="text-sm">{r.label}</div>
              <div className="text-xs text-muted-foreground">{r.sub}</div>
            </button>
          ))}
        </div>
      )}
      {focus && q.trim() && results.length === 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-popover border rounded-md shadow-md z-50 px-3 py-3 text-sm text-muted-foreground">
          No results
        </div>
      )}
    </div>
  );
}
