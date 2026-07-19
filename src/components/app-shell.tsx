import { Link, Outlet, useRouter, useRouterState } from "@tanstack/react-router";
import {
  Shield,
  LayoutDashboard,
  Bell,
  FolderOpen,
  Server,
  Crosshair,
  Activity,
  BookOpen,
  LogOut,
  Moon,
  Sun,
  Sparkles,
  Search,
  FileText,
  ScrollText,
  Settings,
  ShieldCheck,
  BarChart3,
} from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const nav = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/alerts", label: "Alerts", icon: Bell },
  { to: "/incidents", label: "Incidents", icon: FolderOpen },
  { to: "/hunt", label: "Hunt", icon: Search },
  { to: "/agents", label: "Agents", icon: Server },
  { to: "/iocs", label: "IoCs", icon: Crosshair },
  { to: "/rules", label: "Rules", icon: ScrollText },
  { to: "/playbooks", label: "Playbooks", icon: BookOpen },
  { to: "/copilot", label: "Copilot", icon: Sparkles },
  { to: "/simulator", label: "Simulator", icon: Activity },
  { to: "/reports", label: "Reports", icon: BarChart3 },
  { to: "/audit", label: "Audit", icon: FileText },
  { to: "/admin", label: "Admin", icon: ShieldCheck },
  { to: "/settings", label: "Settings", icon: Settings },
] as const;

export function AppShell() {
  const router = useRouter();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [email, setEmail] = useState<string | null>(null);
  const [role, setRole] = useState<string>("t1_analyst");
  const [theme, setTheme] = useState<"dark" | "light">(() =>
    typeof window !== "undefined"
      ? ((localStorage.getItem("theme") as "dark" | "light") ?? "dark")
      : "dark",
  );

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      setEmail(data.user?.email ?? null);
      if (data.user) {
        const { data: r } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", data.user.id)
          .order("role")
          .limit(1)
          .maybeSingle();
        if (r?.role) setRole(r.role);
      }
    });
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    localStorage.setItem("theme", next);
    document.documentElement.classList.remove("dark", "light");
    document.documentElement.classList.add(next);
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    toast.success("Signed out");
    router.navigate({ to: "/login" });
  };

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-border bg-sidebar md:flex">
        <div className="flex h-14 items-center gap-2.5 border-b border-sidebar-border px-4">
          <div className="grid size-7 place-items-center rounded-md bg-primary/15 text-primary">
            <Shield className="size-3.5" />
          </div>
          <div className="leading-tight">
            <div className="font-display text-[13px] font-semibold text-sidebar-foreground">
              Sentinel
            </div>
            <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
              soar · v1
            </div>
          </div>
        </div>
        <nav className="flex-1 space-y-0.5 p-2">
          {nav.map(({ to, label, icon: Icon }) => {
            const active = path === to || path.startsWith(to + "/");
            return (
              <Link
                key={to}
                to={to}
                className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition ${active ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground/80 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"}`}
              >
                <Icon className="size-4" />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-sidebar-border p-3">
          <div className="rounded-md bg-sidebar-accent/60 p-2.5">
            <div className="truncate text-xs font-medium text-sidebar-foreground">
              {email ?? "—"}
            </div>
            <div className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
              {role.replace("_", " ")}
            </div>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-border bg-background/80 px-5 backdrop-blur">
          <div className="flex items-center gap-3">
            <span className="size-1.5 animate-pulse rounded-full bg-sev-low" />
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              live · soc console
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-accent/40 hover:text-foreground"
            >
              {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </button>
            <button
              type="button"
              onClick={signOut}
              aria-label="Sign out"
              className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-destructive/15 hover:text-destructive"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </header>
        <main className="flex-1">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
