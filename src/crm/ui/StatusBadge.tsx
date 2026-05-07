import { Badge } from "@/components/ui/badge";

const map: Record<string, string> = {
  New: "bg-slate-100 text-slate-700 border-slate-200",
  Contacted: "bg-blue-50 text-blue-700 border-blue-200",
  Qualified: "bg-violet-50 text-violet-700 border-violet-200",
  Unqualified: "bg-zinc-100 text-zinc-600 border-zinc-200",
  Converted: "bg-emerald-50 text-emerald-700 border-emerald-200",
  "Proposal Sent": "bg-amber-50 text-amber-700 border-amber-200",
  Negotiation: "bg-orange-50 text-orange-700 border-orange-200",
  Won: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Lost: "bg-rose-50 text-rose-700 border-rose-200",
  Pending: "bg-slate-100 text-slate-700 border-slate-200",
  Completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Overdue: "bg-rose-50 text-rose-700 border-rose-200",
  Low: "bg-slate-100 text-slate-600 border-slate-200",
  Medium: "bg-blue-50 text-blue-700 border-blue-200",
  High: "bg-rose-50 text-rose-700 border-rose-200",
};

export function StatusBadge({ status }: { status: string }) {
  const cls = map[status] ?? "bg-slate-100 text-slate-700 border-slate-200";
  return (
    <Badge variant="outline" className={`${cls} font-medium text-[11px] px-1.5 py-0 h-5 rounded`}>
      {status}
    </Badge>
  );
}

export function RefBadge({ refId }: { refId: string }) {
  return (
    <span className="font-mono text-[11px] text-muted-foreground tracking-tight">{refId}</span>
  );
}
