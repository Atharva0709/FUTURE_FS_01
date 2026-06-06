import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/AppShell";
import { StatusPill } from "@/components/StatusPill";
import {
  dashboardMetrics,
  listLeads,
  revenueByMonth,
  sourceBreakdown,
} from "@/lib/api/crm";
import { SOURCE_COLORS, SOURCE_LABELS } from "@/constants/crm";
import { ArrowDown, ArrowUp, DollarSign, TrendingUp, UserCheck, Users } from "lucide-react";
import {
  LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: DashboardPage,
});

function fmtMoney(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
}

function MetricCard({
  label, value, delta, icon: Icon,
}: { label: string; value: string; delta: number; icon: typeof Users }) {
  const positive = delta >= 0;
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">{label}</span>
        <div className="h-8 w-8 rounded-md bg-primary-soft grid place-items-center text-primary">
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <div className="mt-3 text-2xl font-semibold tracking-tight">{value}</div>
      <div className={`mt-1 flex items-center gap-1 text-xs ${positive ? "text-emerald-600" : "text-red-600"}`}>
        {positive ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />}
        {Math.abs(delta).toFixed(1)}% vs prev 30d
      </div>
    </div>
  );
}

function DashboardPage() {
  const { data: metrics } = useQuery({ queryKey: ["dashboard-metrics"], queryFn: dashboardMetrics });
  const { data: revenue = [] } = useQuery({ queryKey: ["revenue-month"], queryFn: revenueByMonth });
  const { data: sources = [] } = useQuery({ queryKey: ["source-breakdown"], queryFn: sourceBreakdown });
  const { data: leads = [], isLoading } = useQuery({
    queryKey: ["leads", { sortBy: "created_at", sortDir: "desc" }],
    queryFn: () => listLeads({ sortBy: "created_at", sortDir: "desc" }),
  });

  return (
    <AppShell title="Dashboard">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard label="Total Leads" value={String(metrics?.total ?? "—")} delta={metrics?.totalDelta ?? 0} icon={Users} />
        <MetricCard label="Contacted" value={String(metrics?.contacted ?? "—")} delta={metrics?.contactedDelta ?? 0} icon={UserCheck} />
        <MetricCard label="Converted" value={String(metrics?.converted ?? "—")} delta={metrics?.convertedDelta ?? 0} icon={DollarSign} />
        <MetricCard label="Conversion Rate" value={`${(metrics?.conversionRate ?? 0).toFixed(1)}%`} delta={metrics?.conversionDelta ?? 0} icon={TrendingUp} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-6">
        <div className="lg:col-span-2 rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold">Revenue from converted leads</h3>
              <p className="text-xs text-muted-foreground">Last 12 months</p>
            </div>
          </div>
          <div className="h-72 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={revenue}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} tickFormatter={(v) => `$${v / 1000}k`} />
                <Tooltip formatter={(v: number) => fmtMoney(v)} />
                <Line type="monotone" dataKey="revenue" stroke="#4F46E5" strokeWidth={2.5} dot={{ r: 4, fill: "#4F46E5" }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <h3 className="font-semibold">Lead sources</h3>
          <p className="text-xs text-muted-foreground">Breakdown</p>
          <div className="h-72 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={sources} dataKey="count" nameKey="source" innerRadius={50} outerRadius={80} paddingAngle={2}>
                  {sources.map((s) => (
                    <Cell key={s.source} fill={SOURCE_COLORS[s.source]} />
                  ))}
                </Pie>
                <Legend formatter={(v) => SOURCE_LABELS[v as keyof typeof SOURCE_LABELS]} />
                <Tooltip formatter={(v, n) => [v, SOURCE_LABELS[n as keyof typeof SOURCE_LABELS]]} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card mt-6 overflow-hidden">
        <div className="px-5 py-4 border-b border-border">
          <h3 className="font-semibold">Recent transactions</h3>
          <p className="text-xs text-muted-foreground">Latest leads in your pipeline</p>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-secondary/50 text-muted-foreground">
            <tr className="text-left">
              <th className="px-5 py-3 font-medium">ID</th>
              <th className="px-5 py-3 font-medium">Date</th>
              <th className="px-5 py-3 font-medium">Client</th>
              <th className="px-5 py-3 font-medium">Company</th>
              <th className="px-5 py-3 font-medium text-right">Value</th>
              <th className="px-5 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && <tr><td colSpan={6} className="px-5 py-8 text-center text-muted-foreground">Loading…</td></tr>}
            {!isLoading && leads.length === 0 && (
              <tr><td colSpan={6} className="px-5 py-10 text-center text-muted-foreground">No leads yet.</td></tr>
            )}
            {leads.slice(0, 10).map((l) => (
              <tr key={l.id} className="border-t border-border hover:bg-secondary/30">
                <td className="px-5 py-3 font-mono text-xs text-muted-foreground">#{l.id.slice(0, 6)}</td>
                <td className="px-5 py-3">{new Date(l.created_at).toLocaleDateString()}</td>
                <td className="px-5 py-3 font-medium">{l.name}</td>
                <td className="px-5 py-3 text-muted-foreground">{l.company?.name ?? "—"}</td>
                <td className="px-5 py-3 text-right font-medium">{fmtMoney(Number(l.value))}</td>
                <td className="px-5 py-3"><StatusPill status={l.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}
