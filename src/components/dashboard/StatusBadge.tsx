import { STATUS_LABEL, STATUS_STYLE, URGENCY_LABEL, URGENCY_STYLE } from "@/lib/format";
import { cn } from "@/lib/utils";

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-semibold", STATUS_STYLE[status] ?? "bg-muted")}>
      {STATUS_LABEL[status] ?? status}
    </span>
  );
}

export function UrgencyBadge({ urgency }: { urgency: string }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-semibold", URGENCY_STYLE[urgency] ?? "bg-muted")}>
      {URGENCY_LABEL[urgency] ?? urgency}
    </span>
  );
}
