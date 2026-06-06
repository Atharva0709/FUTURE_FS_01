import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { StatusPill } from "@/components/StatusPill";
import {
  createNote, getLead, listNotesForLead, updateLead,
} from "@/lib/api/crm";
import { LEAD_STATUSES, SOURCE_LABELS, STATUS_LABELS } from "@/constants/crm";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Building2, Mail, Phone, DollarSign, Calendar } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/contacts/$id")({
  component: LeadDetailPage,
});

function LeadDetailPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { user } = useAuth();
  const [note, setNote] = useState("");

  const { data: lead, isLoading } = useQuery({ queryKey: ["lead", id], queryFn: () => getLead(id) });
  const { data: notes = [] } = useQuery({ queryKey: ["notes", id], queryFn: () => listNotesForLead(id) });

  const statusMut = useMutation({
    mutationFn: (s: typeof LEAD_STATUSES[number]) => updateLead(id, { status: s }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["lead", id] }); qc.invalidateQueries({ queryKey: ["leads"] }); qc.invalidateQueries({ queryKey: ["status-counts"] }); },
  });

  const noteMut = useMutation({
    mutationFn: () => createNote({
      lead_id: id,
      content: note.trim(),
      author_name: user?.email?.split("@")[0] ?? "You",
    }),
    onSuccess: () => {
      setNote("");
      qc.invalidateQueries({ queryKey: ["notes", id] });
      qc.invalidateQueries({ queryKey: ["lead", id] });
      toast.success("Note added");
    },
  });

  if (isLoading) return <AppShell title="Lead"><p className="text-muted-foreground">Loading…</p></AppShell>;
  if (!lead) return <AppShell title="Lead"><p>Not found</p></AppShell>;

  return (
    <AppShell
      title={lead.name}
      actions={
        <Button variant="outline" onClick={() => navigate({ to: "/contacts" })}>
          <ArrowLeft className="h-4 w-4 mr-1.5" /> Back
        </Button>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-xl border border-border bg-card p-5">
            <h3 className="font-semibold mb-4">Status</h3>
            <div className="flex flex-wrap gap-2">
              {LEAD_STATUSES.map((s) => (
                <button
                  key={s}
                  onClick={() => statusMut.mutate(s)}
                  className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
                    lead.status === s ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border hover:bg-secondary"
                  }`}
                >
                  {STATUS_LABELS[s]}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <h3 className="font-semibold mb-4">Details</h3>
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <Detail icon={Mail} label="Email" value={lead.email} />
              <Detail icon={Phone} label="Phone" value={lead.phone ?? "—"} />
              <Detail icon={Building2} label="Company" value={lead.company?.name ?? "—"} />
              <Detail icon={DollarSign} label="Value" value={`$${Number(lead.value).toLocaleString()}`} />
              <Detail icon={Calendar} label="Created" value={new Date(lead.created_at).toLocaleDateString()} />
              <Detail icon={Calendar} label="Updated" value={new Date(lead.updated_at).toLocaleDateString()} />
              <div className="space-y-1">
                <div className="text-xs text-muted-foreground">Source</div>
                <div>{SOURCE_LABELS[lead.source]}</div>
              </div>
              <div className="space-y-1">
                <div className="text-xs text-muted-foreground">Current status</div>
                <StatusPill status={lead.status} />
              </div>
            </dl>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-card p-5">
            <h3 className="font-semibold mb-3">Add a note</h3>
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Write something to remember…" rows={3} />
            <Button className="mt-3 w-full" disabled={!note.trim() || noteMut.isPending} onClick={() => noteMut.mutate()}>
              Add note
            </Button>
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <h3 className="font-semibold mb-3">Activity</h3>
            {notes.length === 0 && <p className="text-sm text-muted-foreground">No notes yet.</p>}
            <ol className="space-y-4">
              {notes.map((n) => (
                <li key={n.id} className="border-l-2 border-primary pl-3">
                  <p className="text-sm">{n.content}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {n.author_name} · {new Date(n.created_at).toLocaleString()}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function Detail({ icon: Icon, label, value }: { icon: typeof Mail; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2">
      <Icon className="h-4 w-4 text-muted-foreground mt-0.5" />
      <div>
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="font-medium">{value}</div>
      </div>
    </div>
  );
}
