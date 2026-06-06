import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { createNote, listLeads, listRecentNotes } from "@/lib/api/crm";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Plus } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/notes")({
  component: NotesPage,
});

function NotesPage() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [leadId, setLeadId] = useState<string | "">("");
  const [content, setContent] = useState("");

  const { data: notes = [], isLoading } = useQuery({ queryKey: ["recent-notes"], queryFn: () => listRecentNotes(50) });
  const { data: leads = [] } = useQuery({ queryKey: ["leads-min"], queryFn: () => listLeads({ sortBy: "name", sortDir: "asc" }) });

  const mut = useMutation({
    mutationFn: () => createNote({
      lead_id: leadId,
      content: content.trim(),
      author_name: user?.email?.split("@")[0] ?? "You",
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["recent-notes"] });
      setOpen(false); setContent(""); setLeadId("");
      toast.success("Note added");
    },
  });

  return (
    <AppShell
      title="Notes"
      actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4 mr-1.5" /> New Note</Button>}
    >
      {isLoading && <p className="text-muted-foreground">Loading…</p>}
      {!isLoading && notes.length === 0 && (
        <div className="text-center py-16 text-muted-foreground">
          No notes yet. Add the first one to start a paper trail.
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {notes.map((n) => (
          <div key={n.id} className="rounded-xl border border-border bg-card p-5">
            <p className="text-sm leading-relaxed">{n.content}</p>
            <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
              <span>
                {n.lead ? (
                  <Link to="/contacts/$id" params={{ id: n.lead.id }} className="text-primary hover:underline">
                    {n.lead.name}
                  </Link>
                ) : "Unknown lead"}
              </span>
              <span>{n.author_name} · {new Date(n.created_at).toLocaleDateString()}</span>
            </div>
          </div>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>New note</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Select value={leadId} onValueChange={setLeadId}>
              <SelectTrigger><SelectValue placeholder="Select a lead" /></SelectTrigger>
              <SelectContent>
                {leads.map((l) => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <Textarea rows={4} value={content} onChange={(e) => setContent(e.target.value)} placeholder="What happened?" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button disabled={!leadId || !content.trim() || mut.isPending} onClick={() => mut.mutate()}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
