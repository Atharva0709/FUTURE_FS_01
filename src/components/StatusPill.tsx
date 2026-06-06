import { STATUS_COLORS, STATUS_LABELS, type LeadStatus } from "@/constants/crm";

export function StatusPill({ status }: { status: LeadStatus }) {
  const c = STATUS_COLORS[status];
  return (
    <span
      className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium"
      style={{ backgroundColor: c.bg, color: c.fg }}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}
