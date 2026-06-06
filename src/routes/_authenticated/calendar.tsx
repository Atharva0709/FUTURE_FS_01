import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { listLeads } from "@/lib/api/crm";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";

export const Route = createFileRoute("/_authenticated/calendar")({
  component: CalendarPage,
});

function CalendarPage() {
  const [cursor, setCursor] = useState(() => new Date());
  const { data: leads = [] } = useQuery({ queryKey: ["leads-followup"], queryFn: () => listLeads({}) });

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  const startDay = first.getDay();
  const days: (Date | null)[] = [];
  for (let i = 0; i < startDay; i++) days.push(null);
  for (let d = 1; d <= last.getDate(); d++) days.push(new Date(year, month, d));
  while (days.length % 7 !== 0) days.push(null);

  const byDate = new Map<string, typeof leads>();
  for (const l of leads) {
    if (!l.follow_up_date) continue;
    const arr = byDate.get(l.follow_up_date) ?? [];
    arr.push(l);
    byDate.set(l.follow_up_date, arr);
  }

  const monthLabel = first.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  return (
    <AppShell title="Calendar">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">{monthLabel}</h2>
        <div className="flex gap-1">
          <Button variant="outline" size="icon" onClick={() => setCursor(new Date(year, month - 1, 1))}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon" onClick={() => setCursor(new Date(year, month + 1, 1))}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button variant="outline" onClick={() => setCursor(new Date())}>Today</Button>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="grid grid-cols-7 bg-secondary/50 text-xs font-medium text-muted-foreground">
          {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map((d) => (
            <div key={d} className="px-3 py-2">{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {days.map((d, i) => {
            const key = d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` : null;
            const items = (key && byDate.get(key)) || [];
            const today = d && d.toDateString() === new Date().toDateString();
            return (
              <div key={i} className="min-h-[110px] border-t border-l border-border p-2 text-sm">
                {d && (
                  <div className={`text-xs ${today ? "font-bold text-primary" : "text-muted-foreground"}`}>
                    {d.getDate()}
                  </div>
                )}
                <div className="mt-1 space-y-1">
                  {items.slice(0, 3).map((l) => (
                    <Link
                      key={l.id}
                      to="/contacts/$id"
                      params={{ id: l.id }}
                      className="block truncate text-xs px-1.5 py-0.5 rounded bg-primary-soft text-primary hover:bg-primary hover:text-primary-foreground transition-colors"
                    >
                      • {l.name}
                    </Link>
                  ))}
                  {items.length > 3 && <div className="text-[10px] text-muted-foreground">+{items.length - 3} more</div>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
