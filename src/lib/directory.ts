import { queryOptions } from "@tanstack/react-query";
import type { AvailabilityWindow } from "./slots";
import { getDoctors, getHospitals, getSettings, getSpecialties } from "./directory.functions";

export type Hospital = {
  id: string;
  name: string;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  phone: string | null;
  facility_type: "government" | "private";
  departments: string[];
  emergency_services: boolean;
  bed_count: number | null;
  is_demo: boolean;
  source: string;
  last_verified: string | null;
};

export type VerificationStatus = "pending" | "approved" | "rejected";

export type Doctor = {
  id: string;
  full_name: string;
  specialty: string;
  hospital_id: string | null;
  hospital_name: string | null;
  city: string | null;
  qualifications: string;
  experience_years: number;
  languages: string[];
  consultation_modes: Array<"in_person" | "telehealth">;
  bio: string;
  consultation_fee: number | null;
  verification_status: VerificationStatus;
  is_demo: boolean;
  photo_url: string | null;
  availability: AvailabilityWindow[];
};

export type Specialty = { id: string; name: string; description: string };

const FIVE_MIN = 5 * 60_000;

export const hospitalsQuery = queryOptions({
  queryKey: ["hospitals"],
  queryFn: (): Promise<Hospital[]> => getHospitals(),
  staleTime: FIVE_MIN,
});

export const doctorsQuery = queryOptions({
  queryKey: ["doctors"],
  queryFn: (): Promise<Doctor[]> => getDoctors(),
  staleTime: FIVE_MIN,
});

export const specialtiesQuery = queryOptions({
  queryKey: ["specialties"],
  queryFn: (): Promise<Specialty[]> => getSpecialties(),
  staleTime: FIVE_MIN,
});

export const settingsQuery = queryOptions({
  queryKey: ["settings"],
  queryFn: (): Promise<Record<string, string>> => getSettings(),
  staleTime: FIVE_MIN,
});

export type AvailabilityState = "demo" | "not_verified" | "available" | "unavailable";

/** Live availability is only claimed for verified, non-demo doctors with working hours. */
export function availabilityState(d: Doctor): AvailabilityState {
  if (d.verification_status !== "approved") return "not_verified";
  if (d.is_demo) return "demo";
  return d.availability.length > 0 ? "available" : "unavailable";
}

export const AVAILABILITY_LABEL: Record<AvailabilityState, string> = {
  demo: "Demo availability",
  not_verified: "Not verified",
  available: "Available",
  unavailable: "Unavailable",
};

export const MODE_LABEL = { in_person: "In person", telehealth: "Telehealth" } as const;
