import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AppShell } from "@/components/AppShell";
import { StatusPill } from "@/components/StatusPill";
import { LeadFormDialog, type LeadFormValues } from "@/components/LeadFormDialog";
import {
  createLead, deleteLead, listLeads, statusCounts, updateLead, type LeadWithCompany,
} from "@/lib/api/crm";
import { LEAD_STATUSES, SOURCE_LABELS, STATUS_LABELS, type LeadStatus } from "@/constants/crm";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Plus, Search, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/contacts/")({
  component: ContactsPage,
});

function fmtMoney(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
}

function ContactsPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [status, setStatus] = useState<LeadStatus | "all">("all");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<LeadWithCompany | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search), 250);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    const ch = supabase
      .channel("leads-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "leads" }, () => {
        qc.invalidateQueries({ queryKey: ["leads"] });
        qc.invalidateQueries({ queryKey: ["status-counts"] });
        qc.invalidateQueries({ queryKey: ["dashboard-metrics"] });
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [qc]);

  const { data: leads = [], isLoading } = useQuery({
    queryKey: ["leads", { search: debounced, status }],
    queryFn: () => listLeads({ search: debounced, status, sortBy: "created_at", sortDir: "desc" }),
  });
  const { data: counts } = useQuery({ queryKey: ["status-counts"], queryFn: statusCounts });

  const createMut = useMutation({
    mutationFn: (v: LeadFormValues) => createLead({
      ...v,
      phone: v.phone || null,
      follow_up_date: v.follow_up_date || null,
      company_id: v.company_id ?? null,
    }),
    onSuccess: () => { toast.success("Lead created"); qc.invalidateQueries(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });
  const updateMut = useMutation({
    mutationFn: ({ id, v }: { id: string; v: LeadFormValues }) => updateLead(id, {
      ...v,
      phone: v.phone || null,
      follow_up_date: v.follow_up_date || null,
      company_id: v.company_id ?? null,
    }),
    onSuccess: () => { toast.success("Lead updated"); qc.invalidateQueries(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });
  const deleteMut = useMutation({
    mutationFn: deleteLead,
    onSuccess: () => { toast.success("Lead deleted"); qc.invalidateQueries(); },
  });

  return (
    <AppShell
      title="Contacts"
      actions={
        <Button onClick={() => { setEditing(null); setOpen(true); }}>
          <Plus className="h-4 w-4 mr-1.5" /> Add Lead
        </Button>
      }
    >
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <button
          onClick={() => setStatus("all")}
          className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
            status === "all" ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border hover:bg-secondary"
          }`}
        >
          All <span className="ml-1 opacity-70">{counts?.all ?? 0}</span>
        </button>
        {LEAD_STATUSES.map((s) => (
          <button
            key={s}
            onClick={() => setStatus(s)}
            className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
              status === s ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border hover:bg-secondary"
            }`}
          >
            {STATUS_LABELS[s]} <span className="ml-1 opacity-70">{counts?.[s] ?? 0}</span>
          </button>
        ))}
        <div className="ml-auto relative w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or email…"
            className="pl-9"
          />
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-secondary/50 text-muted-foreground">
            <tr className="text-left">
              <th className="px-5 py-3 font-medium">Name</th>
              <th className="px-5 py-3 font-medium">Company</th>
              <th className="px-5 py-3 font-medium">Source</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium text-right">Value</th>
              <th className="px-5 py-3 font-medium">Created</th>
              <th className="px-5 py-3 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {isLoading && <tr><td colSpan={7} className="px-5 py-10 text-center text-muted-foreground">Loading…</td></tr>}
            {!isLoading && leads.length === 0 && (
              <tr><td colSpan={7} className="px-5 py-10 text-center text-muted-foreground">No leads match these filters.</td></tr>
            )}
            {leads.map((l) => (
              <tr key={l.id} className="border-t border-border hover:bg-secondary/30">
                <td className="px-5 py-3">
                  <Link to="/contacts/$id" params={{ id: l.id }} className="font-medium hover:text-primary">
                    {l.name}
                  </Link>
                  <div className="text-xs text-muted-foreground">{l.email}</div>
                </td>
                <td className="px-5 py-3 text-muted-foreground">{l.company?.name ?? "—"}</td>
                <td className="px-5 py-3 text-muted-foreground">{SOURCE_LABELS[l.source]}</td>
                <td className="px-5 py-3"><StatusPill status={l.status} /></td>
                <td className="px-5 py-3 text-right font-medium">{fmtMoney(Number(l.value))}</td>
                <td className="px-5 py-3 text-muted-foreground">{new Date(l.created_at).toLocaleDateString()}</td>
                <td className="px-5 py-3 text-right">
                  <div className="flex justify-end gap-1">
                    <button
                      className="p-1.5 rounded hover:bg-secondary text-muted-foreground hover:text-foreground"
                      onClick={() => { setEditing(l); setOpen(true); }}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      className="p-1.5 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
                      onClick={() => { if (confirm(`Delete ${l.name}?`)) deleteMut.mutate(l.id); }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <LeadFormDialog
        open={open}
        onOpenChange={setOpen}
        initial={editing}
        onSubmit={async (v) => {
          if (editing) await updateMut.mutateAsync({ id: editing.id, v });
          else await createMut.mutateAsync(v);
        }}
      />
    </AppShell>
  );
}
