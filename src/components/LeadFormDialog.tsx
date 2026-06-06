import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery } from "@tanstack/react-query";
import { LEAD_SOURCES, LEAD_STATUSES, SOURCE_LABELS, STATUS_LABELS } from "@/constants/crm";
import { listCompanies, type Lead } from "@/lib/api/crm";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const schema = z.object({
  name: z.string().min(1, "Required").max(120),
  email: z.string().email("Valid email required"),
  phone: z.string().max(40).optional().or(z.literal("")),
  company_id: z.string().uuid().nullable().optional(),
  source: z.enum(["website", "referral", "cold_outreach", "social", "linkedin"]),
  status: z.enum(["new", "contacted", "qualified", "converted", "lost"]),
  value: z.coerce.number().min(0).max(10_000_000),
  follow_up_date: z.string().optional().or(z.literal("")),
});

export type LeadFormValues = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  initial?: Lead | null;
  onSubmit: (values: LeadFormValues) => Promise<void> | void;
}

export function LeadFormDialog({ open, onOpenChange, initial, onSubmit }: Props) {
  const { data: companies = [] } = useQuery({ queryKey: ["companies"], queryFn: () => listCompanies() });

  const form = useForm<LeadFormValues>({
    resolver: zodResolver(schema),
    values: initial
      ? {
          name: initial.name,
          email: initial.email,
          phone: initial.phone ?? "",
          company_id: initial.company_id,
          source: initial.source,
          status: initial.status,
          value: Number(initial.value),
          follow_up_date: initial.follow_up_date ?? "",
        }
      : {
          name: "",
          email: "",
          phone: "",
          company_id: null,
          source: "website",
          status: "new",
          value: 0,
          follow_up_date: "",
        },
  });

  const submit = form.handleSubmit(async (v) => {
    await onSubmit(v);
    form.reset();
    onOpenChange(false);
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{initial ? "Edit lead" : "Add lead"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Name" error={form.formState.errors.name?.message}>
              <Input {...form.register("name")} />
            </Field>
            <Field label="Email" error={form.formState.errors.email?.message}>
              <Input type="email" {...form.register("email")} />
            </Field>
            <Field label="Phone">
              <Input {...form.register("phone")} />
            </Field>
            <Field label="Value (USD)" error={form.formState.errors.value?.message}>
              <Input type="number" step="0.01" {...form.register("value")} />
            </Field>
            <Field label="Company">
              <Select
                value={form.watch("company_id") ?? "none"}
                onValueChange={(v) => form.setValue("company_id", v === "none" ? null : v)}
              >
                <SelectTrigger><SelectValue placeholder="Select company" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">— None —</SelectItem>
                  {companies.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Source">
              <Select value={form.watch("source")} onValueChange={(v) => form.setValue("source", v as LeadFormValues["source"])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {LEAD_SOURCES.map((s) => <SelectItem key={s} value={s}>{SOURCE_LABELS[s]}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Status">
              <Select value={form.watch("status")} onValueChange={(v) => form.setValue("status", v as LeadFormValues["status"])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {LEAD_STATUSES.map((s) => <SelectItem key={s} value={s}>{STATUS_LABELS[s]}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Follow-up">
              <Input type="date" {...form.register("follow_up_date")} />
            </Field>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {initial ? "Save changes" : "Create lead"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs">{label}</Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
