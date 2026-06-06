import type { Database } from "@/integrations/supabase/types";

export type LeadStatus = Database["public"]["Enums"]["lead_status"];
export type LeadSource = Database["public"]["Enums"]["lead_source"];

export const LEAD_STATUSES: LeadStatus[] = [
  "new",
  "contacted",
  "qualified",
  "converted",
  "lost",
];

export const LEAD_SOURCES: LeadSource[] = [
  "website",
  "referral",
  "cold_outreach",
  "social",
  "linkedin",
];

export const STATUS_LABELS: Record<LeadStatus, string> = {
  new: "New",
  contacted: "Contacted",
  qualified: "Qualified",
  converted: "Converted",
  lost: "Lost",
};

export const SOURCE_LABELS: Record<LeadSource, string> = {
  website: "Website",
  referral: "Referral",
  cold_outreach: "Cold Outreach",
  social: "Social",
  linkedin: "LinkedIn",
};

export const STATUS_COLORS: Record<LeadStatus, { bg: string; fg: string }> = {
  new: { bg: "#EFF6FF", fg: "#3B82F6" },
  contacted: { bg: "#FFFBEB", fg: "#D97706" },
  qualified: { bg: "#EDE9FE", fg: "#7C3AED" },
  converted: { bg: "#ECFDF5", fg: "#059669" },
  lost: { bg: "#FEF2F2", fg: "#DC2626" },
};

export const SOURCE_COLORS: Record<LeadSource, string> = {
  website: "#4F46E5",
  referral: "#059669",
  cold_outreach: "#D97706",
  social: "#EC4899",
  linkedin: "#0EA5E9",
};

export const NAV_SECTIONS = [
  {
    label: null,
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
] as const;
