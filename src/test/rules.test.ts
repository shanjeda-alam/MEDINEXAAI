import { describe, expect, it } from "vitest";
import { screenText, suggestSpecialty } from "@/lib/triage";
import { homeFor, isStaffEmail } from "@/lib/accounts";
import { openSlots, slotsForDate, slotToIso } from "@/lib/slots";

describe("red-flag screening", () => {
  it("flags life-threatening symptoms as emergency, in English and Bangla", () => {
    expect(screenText("I have severe chest pain since morning").level).toBe("emergency");
    expect(screenText("My father is unconscious").level).toBe("emergency");
    expect(screenText("আমার বুকে ব্যথা হচ্ছে").level).toBe("emergency");
  });
  it("flags urgent symptoms and leaves mild ones non-urgent", () => {
    expect(screenText("I think it is a fracture in my wrist").level).toBe("urgent");
    expect(screenText("mild headache since yesterday").level).toBe("non_urgent");
  });
  it("suggests a specialty with a General Medicine fallback", () => {
    expect(suggestSpecialty("itchy skin rash on my arm")).toBe("Dermatology");
    expect(suggestSpecialty("I feel tired")).toBe("General Medicine");
  });
});

describe("appointment slots", () => {
  const windows = [{ day_of_week: 1, start_time: "09:00", end_time: "11:00" }];
  it("offers 30-minute slots only on the doctor's working days", () => {
    expect(slotsForDate(windows, "2027-01-04")).toEqual(["09:00", "09:30", "10:00", "10:30"]);
    expect(slotsForDate(windows, "2027-01-05")).toEqual([]);
  });
  it("hides slots that are already booked or in the past", () => {
    const now = new Date("2027-01-04T03:10:00Z"); // 09:10 in Dhaka
    const taken = [slotToIso("2027-01-04", "10:00")];
    expect(openSlots(windows, "2027-01-04", taken, now)).toEqual(["09:30", "10:30"]);
  });
});

describe("account emails", () => {
  it("treats only @medinexa-ai.tech addresses as doctor (staff) emails", () => {
    expect(isStaffEmail("dr.rahim@medinexa-ai.tech")).toBe(true);
    expect(isStaffEmail("Dr.Rahim@MEDINEXA-AI.TECH")).toBe(true);
    expect(isStaffEmail("rahim@gmail.com")).toBe(false);
    expect(isStaffEmail("rahim@medinexa-ai.tech.evil.com")).toBe(false);
    expect(isStaffEmail("medinexa-ai.tech@gmail.com")).toBe(false);
  });
  it("sends the admin to the admin dashboard, doctors to their workspace and personal emails to the patient dashboard", () => {
    expect(homeFor({ email: "admin@medinexa-ai.tech", isAdmin: true })).toBe("/admin");
    expect(homeFor({ email: "dr.rahim@medinexa-ai.tech", isAdmin: false })).toBe("/dashboard/doctor");
    expect(homeFor({ email: "rahim@gmail.com", isAdmin: false })).toBe("/dashboard");
  });
});
