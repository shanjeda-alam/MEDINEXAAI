import type { Doctor, Hospital, Specialty } from "./directory";
import { publicClient } from "./supabase-public.server";

/** Admins can turn sample records off in settings (demo_mode = false). */
async function demoVisible(): Promise<boolean> {
  const { data } = await publicClient().from("system_settings").select("value").eq("key", "demo_mode").maybeSingle();
  return data?.value !== "false";
}

export async function fetchHospitals(): Promise<Hospital[]> {
  const showDemo = await demoVisible();
  const { data, error } = await publicClient()
    .from("hospitals")
    .select("id,name,address,city,latitude,longitude,phone,facility_type,departments,emergency_services,bed_count,is_demo,source,last_verified")
    .eq("is_active", true)
    .order("name");
  if (error) {
    console.error("fetchHospitals", error.message);
    throw new Error("Hospitals are unavailable right now.");
  }
  return data.filter((h) => showDemo || !h.is_demo).map((h) => ({ ...h, facility_type: h.facility_type === "private" ? "private" : "government" }));
}

export async function fetchDoctors(): Promise<Doctor[]> {
  const showDemo = await demoVisible();
  const { data, error } = await publicClient()
    .from("doctor_profiles")
    .select(
      "id,full_name,qualifications,experience_years,languages,consultation_modes,bio,consultation_fee,verification_status,is_demo,photo_url,hospital_id,specialties(name),hospitals(name,city),doctor_availability(day_of_week,start_time,end_time)",
    )
    .eq("verification_status", "approved")
    .order("full_name");
  if (error) {
    console.error("fetchDoctors", error.message);
    throw new Error("Doctors are unavailable right now.");
  }
  return data.filter((d) => showDemo || !d.is_demo).map((d) => ({
    id: d.id,
    full_name: d.full_name,
    specialty: d.specialties?.name ?? "General Medicine",
    hospital_id: d.hospital_id,
    hospital_name: d.hospitals?.name ?? null,
    city: d.hospitals?.city ?? null,
    qualifications: d.qualifications,
    experience_years: d.experience_years,
    languages: d.languages,
    consultation_modes: d.consultation_modes.flatMap((m) => (m === "in_person" || m === "telehealth" ? [m] : [])),
    bio: d.bio,
    consultation_fee: d.consultation_fee,
    verification_status: "approved",
    is_demo: d.is_demo,
    photo_url: d.photo_url,
    availability: d.doctor_availability,
  }));
}

export async function fetchSpecialties(): Promise<Specialty[]> {
  const { data, error } = await publicClient().from("specialties").select("id,name,description").order("name");
  if (error) {
    console.error("fetchSpecialties", error.message);
    throw new Error("Specialties are unavailable right now.");
  }
  return data;
}

export async function fetchSettings(): Promise<Record<string, string>> {
  const { data, error } = await publicClient().from("system_settings").select("key,value");
  if (error) {
    console.error("fetchSettings", error.message);
    return {};
  }
  return Object.fromEntries(data.map((s) => [s.key, s.value]));
}
