import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { companyLeadCounts, listCompanies } from "@/lib/api/crm";
import { Input } from "@/components/ui/input";
import { Search, MapPin } from "lucide-react";

export const Route = createFileRoute("/_authenticated/companies")({
  component: CompaniesPage,
});

function CompaniesPage() {
  const [search, setSearch] = useState("");
  const { data: companies = [], isLoading } = useQuery({
    queryKey: ["companies", search],
    queryFn: () => listCompanies(search),
  });
  const { data: counts = {} } = useQuery({ queryKey: ["company-counts"], queryFn: companyLeadCounts });

  return (
    <AppShell title="Companies">
      <div className="relative w-72 mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search companies…" className="pl-9" />
      </div>

      {isLoading && <p className="text-muted-foreground">Loading…</p>}
      {!isLoading && companies.length === 0 && (
        <div className="text-center py-16 text-muted-foreground">No companies found.</div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {companies.map((c) => (
          <div key={c.id} className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-start gap-3">
              <div
                className="h-12 w-12 rounded-lg grid place-items-center text-white font-semibold text-lg"
                style={{ backgroundColor: c.color }}
              >
                {c.name[0]}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold truncate">{c.name}</h3>
                  {c.is_active && (
                    <span className="text-[10px] uppercase tracking-wider font-semibold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700">
                      Active
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">{c.category ?? "—"}</p>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between text-sm">
              <div className="flex items-center gap-1 text-muted-foreground">
                <MapPin className="h-3.5 w-3.5" />
                {[c.city, c.state].filter(Boolean).join(", ") || "—"}
              </div>
              <span className="text-xs font-medium text-primary">{counts[c.id] ?? 0} leads</span>
            </div>
          </div>
        ))}
      </div>
    </AppShell>
  );
}
