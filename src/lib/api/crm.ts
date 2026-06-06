import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { LeadSource, LeadStatus } from "@/constants/crm";

export type Company = Database["public"]["Tables"]["companies"]["Row"];
export type Lead = Database["public"]["Tables"]["leads"]["Row"];
export type Note = Database["public"]["Tables"]["notes"]["Row"];

export type LeadWithCompany = Lead & { company: Company | null };

export interface LeadFilter {
  search?: string;
  status?: LeadStatus | "all";
  source?: LeadSource | "all";
  sortBy?: "created_at" | "value" | "name";
  sortDir?: "asc" | "desc";
}

export async function listLeads(filter: LeadFilter = {}): Promise<LeadWithCompany[]> {
  let q = supabase.from("leads").select("*, company:companies(*)");
  if (filter.status && filter.status !== "all") q = q.eq("status", filter.status);
  if (filter.source && filter.source !== "all") q = q.eq("source", filter.source);
  if (filter.search && filter.search.trim()) {
    const s = `%${filter.search.trim()}%`;
    q = q.or(`name.ilike.${s},email.ilike.${s}`);
  }
  const sortBy = filter.sortBy ?? "created_at";
  q = q.order(sortBy, { ascending: filter.sortDir === "asc" });
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as LeadWithCompany[];
}

export async function getLead(id: string): Promise<LeadWithCompany | null> {
  const { data, error } = await supabase
    .from("leads")
    .select("*, company:companies(*)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data as LeadWithCompany | null;
}

export async function statusCounts(): Promise<Record<LeadStatus | "all", number>> {
  const { data, error } = await supabase.from("leads").select("status");
  if (error) throw error;
  const out: Record<string, number> = { all: data?.length ?? 0 };
  for (const r of data ?? []) out[r.status] = (out[r.status] ?? 0) + 1;
  return out as Record<LeadStatus | "all", number>;
}

export async function createLead(input: Database["public"]["Tables"]["leads"]["Insert"]) {
  const { data, error } = await supabase.from("leads").insert(input).select().single();
  if (error) throw error;
  return data;
}

export async function updateLead(id: string, input: Database["public"]["Tables"]["leads"]["Update"]) {
  const { data, error } = await supabase.from("leads").update(input).eq("id", id).select().single();
  if (error) throw error;
  return data;
}

export async function deleteLead(id: string) {
  const { error } = await supabase.from("leads").delete().eq("id", id);
  if (error) throw error;
}

export async function listCompanies(search?: string): Promise<Company[]> {
  let q = supabase.from("companies").select("*").order("name");
  if (search && search.trim()) q = q.ilike("name", `%${search.trim()}%`);
  const { data, error } = await q;
  if (error) throw error;
  return data ?? [];
}

export async function companyLeadCounts(): Promise<Record<string, number>> {
  const { data, error } = await supabase.from("leads").select("company_id");
  if (error) throw error;
  const out: Record<string, number> = {};
  for (const r of data ?? []) if (r.company_id) out[r.company_id] = (out[r.company_id] ?? 0) + 1;
  return out;
}

export async function listNotesForLead(leadId: string): Promise<Note[]> {
  const { data, error } = await supabase
    .from("notes")
    .select("*")
    .eq("lead_id", leadId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function listRecentNotes(limit = 50): Promise<(Note & { lead: { id: string; name: string } | null })[]> {
  const { data, error } = await supabase
    .from("notes")
    .select("*, lead:leads(id, name)")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as (Note & { lead: { id: string; name: string } | null })[];
}

export async function createNote(input: Database["public"]["Tables"]["notes"]["Insert"]) {
  const { data, error } = await supabase.from("notes").insert(input).select().single();
  if (error) throw error;
  return data;
}

// Analytics
export interface DashboardMetrics {
  total: number;
  contacted: number;
  converted: number;
  conversionRate: number;
  totalDelta: number;
  contactedDelta: number;
  convertedDelta: number;
  conversionDelta: number;
}

export async function dashboardMetrics(): Promise<DashboardMetrics> {
  const { data, error } = await supabase.from("leads").select("status, created_at");
  if (error) throw error;
  const now = Date.now();
  const d30 = 30 * 24 * 3600 * 1000;
  const cur = (data ?? []).filter((r) => now - new Date(r.created_at).getTime() <= d30);
  const prev = (data ?? []).filter((r) => {
    const t = now - new Date(r.created_at).getTime();
    return t > d30 && t <= 2 * d30;
  });
  const calc = (rows: typeof data) => {
    const arr = rows ?? [];
    const total = arr.length;
    const contacted = arr.filter((r) => ["contacted", "qualified", "converted"].includes(r.status)).length;
    const converted = arr.filter((r) => r.status === "converted").length;
    return { total, contacted, converted, rate: total ? (converted / total) * 100 : 0 };
  };
  const all = calc(data);
  const c = calc(cur);
  const p = calc(prev);
  const pct = (a: number, b: number) => (b === 0 ? (a > 0 ? 100 : 0) : ((a - b) / b) * 100);
  return {
    total: all.total,
    contacted: all.contacted,
    converted: all.converted,
    conversionRate: all.rate,
    totalDelta: pct(c.total, p.total),
    contactedDelta: pct(c.contacted, p.contacted),
    convertedDelta: pct(c.converted, p.converted),
    conversionDelta: pct(c.rate, p.rate),
  };
}

export async function revenueByMonth(): Promise<{ month: string; revenue: number }[]> {
  const { data, error } = await supabase.from("leads").select("value, created_at, status");
  if (error) throw error;
  const buckets = new Map<string, number>();
  const now = new Date();
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    buckets.set(`${d.getFullYear()}-${d.getMonth()}`, 0);
  }
  for (const r of data ?? []) {
    if (r.status !== "converted") continue;
    const d = new Date(r.created_at);
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + Number(r.value));
  }
  const labels = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return Array.from(buckets.entries()).map(([k, v]) => {
    const [, m] = k.split("-").map(Number);
    return { month: labels[m], revenue: v };
  });
}

export async function sourceBreakdown(): Promise<{ source: LeadSource; count: number }[]> {
  const { data, error } = await supabase.from("leads").select("source");
  if (error) throw error;
  const map = new Map<LeadSource, number>();
  for (const r of data ?? []) map.set(r.source, (map.get(r.source) ?? 0) + 1);
  return Array.from(map.entries()).map(([source, count]) => ({ source, count }));
}
