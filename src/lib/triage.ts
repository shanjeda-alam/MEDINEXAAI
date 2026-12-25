/**
 * Rule-based safety screen, ported from the original Medinexa triage service.
 * It runs before any AI reply so red-flag symptoms are never delayed by the model.
 * It is NOT clinically validated and never produces a diagnosis.
 */
export type UrgencyLevel = "emergency" | "urgent" | "non_urgent";

export const EMERGENCY_KEYWORDS = [
  "chest pain", "heart attack", "can't breathe", "cant breathe", "cannot breathe",
  "difficulty breathing", "shortness of breath", "unconscious", "not breathing",
  "severe bleeding", "won't stop bleeding", "wont stop bleeding", "heavy bleeding",
  "seizure", "convulsion", "stroke", "face drooping", "arm weakness", "speech difficulty",
  "poisoning", "poison", "overdose", "swallowed",
  "choking", "can't swallow",
  "head injury", "head trauma", "spine injury", "neck injury",
  "major burn", "third degree burn", "electrical burn",
  "anaphylaxis", "severe allergic", "throat swelling",
  "suicidal", "suicide", "self harm", "want to die",
  "gunshot", "stabbing", "stab wound",
  // Bangla
  "বুকে ব্যথা", "বুকে ব্যাথা", "হার্ট অ্যাটাক", "শ্বাসকষ্ট", "শ্বাস নিতে পারছি না", "শ্বাস নিতে কষ্ট",
  "অজ্ঞান", "জ্ঞান নেই", "খিঁচুনি", "স্ট্রোক", "প্রচুর রক্তপাত", "রক্ত বন্ধ হচ্ছে না",
  "বিষ", "গলায় আটকে", "আত্মহত্যা", "মরে যেতে চাই", "মাথায় আঘাত",
] as const;

export const URGENT_KEYWORDS = [
  "broken bone", "fracture", "dislocation",
  "deep cut", "laceration", "wound",
  "high fever", "fever over 103", "fever over 39",
  "vomiting blood", "blood in stool", "blood in urine",
  "severe pain", "intense pain", "unbearable pain",
  "allergic reaction", "hives", "swelling",
  "eye injury", "eye pain", "sudden vision loss",
  "animal bite", "snake bite", "insect sting",
  "infection", "pus", "red streaks",
  "dehydration", "not urinating",
  "concussion", "dizzy", "fainting",
  // Bangla
  "হাড় ভেঙে", "হাড় ভাঙা", "গভীর কাটা", "তীব্র জ্বর", "প্রচণ্ড ব্যথা", "তীব্র ব্যথা",
  "সাপে কেটেছে", "কুকুরে কামড়", "ফুলে গেছে", "পুঁজ",
] as const;

export const RED_FLAGS = [
  "Chest pain or pressure",
  "Trouble breathing",
  "Unconsciousness or not responding",
  "Heavy bleeding that won't stop",
  "Signs of stroke: face drooping, arm weakness, slurred speech",
  "Seizure or convulsions",
  "Poisoning or overdose",
  "Choking",
  "Serious head, neck or spine injury",
  "Large or electrical burns",
  "Severe allergic reaction or throat swelling",
  "Thoughts of suicide or self-harm",
];

export type TriageResult = { level: UrgencyLevel; trigger: string | null };

export function screenText(text: string): TriageResult {
  const t = text.toLowerCase().replace(/[’`]/g, "'").trim();
  for (const k of EMERGENCY_KEYWORDS) if (t.includes(k)) return { level: "emergency", trigger: k };
  for (const k of URGENT_KEYWORDS) if (t.includes(k)) return { level: "urgent", trigger: k };
  return { level: "non_urgent", trigger: null };
}

const SPECIALTY_MAP: Array<[string, string]> = [
  ["heart", "Cardiology"], ["chest", "Cardiology"], ["cardiac", "Cardiology"], ["palpitation", "Cardiology"],
  ["skin", "Dermatology"], ["rash", "Dermatology"], ["acne", "Dermatology"],
  ["bone", "Orthopedics"], ["fracture", "Orthopedics"], ["joint", "Orthopedics"], ["back pain", "Orthopedics"], ["sprain", "Orthopedics"],
  ["child", "Pediatrics"], ["baby", "Pediatrics"], ["kid", "Pediatrics"],
  ["eye", "Ophthalmology"], ["vision", "Ophthalmology"],
  ["mental", "Psychiatry"], ["depression", "Psychiatry"], ["anxiety", "Psychiatry"],
  ["stomach", "Gastroenterology"], ["digestion", "Gastroenterology"],
  ["brain", "Neurology"], ["headache", "Neurology"], ["nerve", "Neurology"],
  ["pregnan", "Obstetrics & Gynecology"], ["gynec", "Obstetrics & Gynecology"],
  ["ear", "ENT"], ["nose", "ENT"], ["throat", "ENT"],
  ["kidney", "Nephrology"],
  ["lung", "Pulmonology"], ["breathing", "Pulmonology"], ["asthma", "Pulmonology"],
  ["diabetes", "Endocrinology"], ["thyroid", "Endocrinology"], ["hormone", "Endocrinology"],
  ["cancer", "Oncology"], ["tumor", "Oncology"],
];

/** Suggests a specialty from free text; falls back to General Medicine. */
export function suggestSpecialty(text: string): string {
  const t = text.toLowerCase();
  for (const [k, s] of SPECIALTY_MAP) {
    if (new RegExp(`(^|[^a-z])${k}`).test(t)) return s;
  }
  return "General Medicine";
}
