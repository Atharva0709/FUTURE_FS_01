import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import {
  LayoutDashboard,
  StickyNote,
  Calendar,
  Users,
  Building2,
  LogOut,
  Settings,
  Bell,
  Mail,
  CheckSquare,
  Plug,
  BarChart3,
} from "lucide-react";
import type { ReactNode } from "react";

const ICONS: Record<string, typeof LayoutDashboard> = {
  LayoutDashboard, StickyNote, Calendar, Users, Building2,
  Bell, Mail, CheckSquare, Plug, BarChart3, Settings,
};

const NAV = [
  {
    label: null as string | null,
    items: [
      { to: "/dashboard", label: "Dashboard", icon: "LayoutDashboard" },
      { to: "/notes", label: "Notes", icon: "StickyNote" },
      { to: "/calendar", label: "Calendar", icon: "Calendar" },
    ],
  },
  {
    label: "DATABASE",
    items: [
      { to: "/contacts", label: "Contacts", icon: "Users" },
      { to: "/companies", label: "Companies", icon: "Building2" },
    ],
  },
];

export function Brand({ className = "" }: { className?: string }) {
  return (
    <span className={`brand-mark text-2xl ${className}`}>
      imp<b>Act</b>
    </span>
  );
}

export function AppShell({ children, title, actions }: { children: ReactNode; title: string; actions?: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { user } = useAuth();
  const navigate = useNavigate();

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/login" });
  };

  return (
    <div className="min-h-screen flex bg-background">
      <aside className="hidden md:flex w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar">
        <div className="px-6 py-6">
          <Brand />
          <p className="text-xs text-muted-foreground mt-1">Turn leads into action.</p>
        </div>
        <nav className="flex-1 px-3 space-y-6">
          {NAV.map((section, i) => (
            <div key={i}>
              {section.label && (
                <div className="px-3 mb-2 text-[10px] font-semibold tracking-widest text-muted-foreground">
                  {section.label}
                </div>
              )}
              <ul className="space-y-1">
                {section.items.map((it) => {
                  const Icon = ICONS[it.icon];
                  const active = pathname === it.to || pathname.startsWith(it.to + "/");
                  return (
                    <li key={it.to}>
                      <Link
                        to={it.to}
                        className={`relative flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors ${
                          active
                            ? "bg-primary-soft text-primary font-medium"
                            : "text-sidebar-foreground hover:bg-secondary"
                        }`}
                      >
                        {active && (
                          <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-primary" />
                        )}
                        <Icon className="h-4 w-4" />
                        {it.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
        <div className="p-3 border-t border-sidebar-border">
          <div className="flex items-center gap-3 px-3 py-2">
            <div className="h-8 w-8 rounded-full bg-primary text-primary-foreground grid place-items-center text-xs font-semibold">
              {user?.email?.[0]?.toUpperCase() ?? "U"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium truncate">{user?.email ?? "Guest"}</p>
            </div>
            <button onClick={signOut} className="text-muted-foreground hover:text-foreground" title="Sign out">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 border-b border-border bg-card px-6 flex items-center justify-between">
          <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
          <div className="flex items-center gap-2">{actions}</div>
        </header>
        <div className="flex-1 p-6">{children}</div>
      </main>
    </div>
  );
}
