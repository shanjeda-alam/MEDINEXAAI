import { useQuery } from "@tanstack/react-query";
import { DEFAULT_EMERGENCY_NUMBER } from "@/lib/config";
import { settingsQuery } from "@/lib/directory";

/** The local emergency number an admin configured; falls back to the built-in default at once. */
export function useEmergencyNumber(): string {
  const { data } = useQuery(settingsQuery);
  return data?.["emergency_number"]?.trim() || DEFAULT_EMERGENCY_NUMBER;
}
