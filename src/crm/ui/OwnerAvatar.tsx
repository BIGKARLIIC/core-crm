import type { User } from "../types";

export function OwnerAvatar({ user, size = 22 }: { user?: User | null; size?: number }) {
  if (!user) return <span className="text-xs text-muted-foreground">—</span>;
  return (
    <span
      title={user.name}
      className="inline-flex items-center justify-center rounded-full bg-slate-200 text-slate-700 font-medium"
      style={{ width: size, height: size, fontSize: size * 0.42 }}
    >
      {user.initials}
    </span>
  );
}
