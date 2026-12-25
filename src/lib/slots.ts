import { APP_UTC_OFFSET } from "./config";

export type AvailabilityWindow = {
  /** 0 = Sunday … 6 = Saturday */
  day_of_week: number;
  start_time: string; // HH:MM
  end_time: string; // HH:MM
};

export const SLOT_MINUTES = 30;

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(":");
  return Number(h ?? 0) * 60 + Number(m ?? 0);
};
const toHHMM = (min: number) =>
  `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

/** Day of week (0 = Sunday) for a YYYY-MM-DD calendar date. */
export function dayOfWeek(date: string): number {
  return new Date(`${date}T12:00:00Z`).getUTCDay();
}

/** All 30-minute start times a doctor offers on a calendar date. */
export function slotsForDate(windows: AvailabilityWindow[], date: string): string[] {
  const dow = dayOfWeek(date);
  const out: string[] = [];
  for (const w of windows) {
    if (w.day_of_week !== dow) continue;
    for (let t = toMin(w.start_time); t + SLOT_MINUTES <= toMin(w.end_time); t += SLOT_MINUTES) {
      out.push(toHHMM(t));
    }
  }
  return [...new Set(out)].sort();
}

/** ISO timestamp for a Bangladesh-local date and time. */
export function slotToIso(date: string, time: string): string {
  return new Date(`${date}T${time}:00${APP_UTC_OFFSET}`).toISOString();
}

/** Slots still open: offered by the doctor, in the future, and not already taken. */
export function openSlots(
  windows: AvailabilityWindow[],
  date: string,
  takenIso: string[],
  now: Date = new Date(),
): string[] {
  const taken = new Set(takenIso.map((t) => new Date(t).getTime()));
  return slotsForDate(windows, date).filter((time) => {
    const ts = new Date(slotToIso(date, time)).getTime();
    return ts > now.getTime() && !taken.has(ts);
  });
}

export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
