import { APP_TIMEZONE } from "./config";

export const fmtDateTime = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: APP_TIMEZONE, weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(iso));

export const fmtDate = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: APP_TIMEZONE, day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));

export const fmtTime = (hhmm: string) => {
  const [h, m] = hhmm.split(":");
  const hour = Number(h ?? 0);
  return `${hour % 12 || 12}:${m ?? "00"} ${hour < 12 ? "AM" : "PM"}`;
};

/** Today's calendar date in Bangladesh, as YYYY-MM-DD. */
export const todayInDhaka = (now: Date = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: APP_TIMEZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export const STATUS_LABEL: Record<string, string> = {
  requested: "Requested",
  confirmed: "Confirmed",
  rejected: "Rejected",
  reschedule_requested: "Reschedule requested",
  cancelled: "Cancelled",
  completed: "Completed",
};

export const STATUS_STYLE: Record<string, string> = {
  requested: "bg-warning-soft text-warning-foreground",
  confirmed: "bg-success-soft text-success",
  rejected: "bg-emergency-soft text-destructive",
  reschedule_requested: "bg-accent text-accent-foreground",
  cancelled: "bg-muted text-muted-foreground",
  completed: "bg-secondary/15 text-secondary",
};

export const URGENCY_LABEL: Record<string, string> = { emergency: "Emergency", urgent: "Urgent", non_urgent: "Non-urgent" };
export const URGENCY_STYLE: Record<string, string> = {
  emergency: "bg-destructive text-destructive-foreground",
  urgent: "bg-warning text-warning-foreground",
  non_urgent: "bg-success-soft text-success",
};
