import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loginMock } from "@/crm/store";
import { toast } from "sonner";

export const Route = createFileRoute("/login")({
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("alex@acme.lv");
  const [password, setPassword] = useState("demo");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error("Email and password are required");
      return;
    }
    const user = loginMock(email);
    toast.success(`Welcome, ${user.name.split(" ")[0]}`);
    navigate({ to: "/dashboard" });
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-muted/40 px-4">
      <div className="w-full max-w-sm bg-card border rounded-lg p-6">
        <div className="mb-5">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-7 h-7 rounded bg-slate-900 text-white flex items-center justify-center text-xs font-bold">C</div>
            <span className="font-semibold">CRM</span>
          </div>
          <h1 className="text-lg font-semibold mt-3">Sign in</h1>
          <p className="text-sm text-muted-foreground mt-1">Use any email and password to continue.</p>
        </div>
        <form onSubmit={submit} className="space-y-3">
          <div>
            <Label htmlFor="email" className="text-xs">Email</Label>
            <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label htmlFor="password" className="text-xs">Password</Label>
            <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1" />
          </div>
          <Button type="submit" className="w-full">Sign in</Button>
        </form>
        <p className="text-xs text-muted-foreground mt-4 text-center">
          Demo users: alex@acme.lv · maria@acme.lv · janis@acme.lv
        </p>
      </div>
    </div>
  );
}
