import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { CHAT_MODEL } from "./assistant-prompt.server";
import { screenText, suggestSpecialty, type UrgencyLevel } from "./triage";

const resultSchema = z.object({
  urgency: z.enum(["emergency", "urgent", "non_urgent"]),
  summary: z.string(),
  observations: z.array(z.string()),
  cannot_determine: z.array(z.string()),
  next_steps: z.array(z.string()),
  first_aid: z.array(z.string()),
  warning_signs: z.array(z.string()),
  suggested_specialty: z.string(),
});

const strArr = { type: "array", items: { type: "string" } } as const;
const jsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["urgency", "summary", "observations", "cannot_determine", "next_steps", "first_aid", "warning_signs", "suggested_specialty"],
  properties: {
    urgency: { type: "string", enum: ["emergency", "urgent", "non_urgent"] },
    summary: { type: "string" },
    observations: strArr,
    cannot_determine: strArr,
    next_steps: strArr,
    first_aid: strArr,
    warning_signs: strArr,
    suggested_specialty: { type: "string" },
  },
} as const;

const RANK: Record<UrgencyLevel, number> = { non_urgent: 0, urgent: 1, emergency: 2 };

export type AssessmentResult =
  | { ok: true; id: string }
  | { ok: false; error: string };

export async function analyseInjury(
  supabase: SupabaseClient<Database>,
  userId: string,
  data: { description: string; imageDataUrl?: string | undefined; imagePath?: string | undefined },
): Promise<AssessmentResult> {
  if (!data.description && !data.imageDataUrl) return { ok: false, error: "Describe the injury or add a photo." };
  if (data.imagePath && !data.imagePath.startsWith(`${userId}/`)) return { ok: false, error: "Invalid photo." };

  const [{ data: profile }, { data: specs }] = await Promise.all([
    supabase.from("profiles").select("is_active,consent_ai_processing").eq("id", userId).maybeSingle(),
    supabase.from("specialties").select("name").order("name"),
  ]);
  if (profile && !profile.is_active) return { ok: false, error: "This account is suspended." };
  if (profile && !profile.consent_ai_processing) {
    return { ok: false, error: "AI processing is turned off in your privacy settings." };
  }
  const specialties = (specs ?? []).map((s) => s.name);
  const rule = screenText(data.description);

  let raw = "";
  try {
    const stream = await streamResponse({
      model: CHAT_MODEL,
      instructions: `You assess a described injury${data.imageDataUrl ? " and a photo of it" : ""} for the Medinexa AI app and return JSON only.
Rules:
- Reply in the language of the description (Bangla or English); default to English.
- observations: only what is visible in the photo or stated by the user (wounds, swelling, redness, burns, visible skin abnormalities). Phrase as possibilities, never as a confirmed diagnosis.
- cannot_determine: what cannot be judged from a photo or text (depth, fracture, internal injury, infection, nerve or tendon damage, etc.).
- urgency: "emergency" for possibly life- or limb-threatening, "urgent" if it should be seen by a clinician today, otherwise "non_urgent". When unsure, choose the more cautious level.
- next_steps: 3-5 concrete steps. first_aid: 3-6 safe first-aid education steps. warning_signs: 3-5 signs that mean seek care immediately.
- No prescription medicines or doses.
- suggested_specialty: exactly one of: ${specialties.join(", ")}.
- If the image is not a body part or injury, say so in summary, leave observations empty and set urgency from the text only.`,
      input: [
        {
          role: "user",
          content: [
            { type: "input_text", text: `Return JSON. Injury description: ${data.description || "(no description given, photo only)"}` },
            ...(data.imageDataUrl ? [{ type: "input_image" as const, image_url: data.imageDataUrl, detail: "auto" as const }] : []),
          ],
        },
      ],
      text: { format: { type: "json_schema", name: "injury_assessment", schema: jsonSchema, strict: true } },
    });
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") raw += event.delta;
    }
  } catch (err) {
    console.error("injury gateway", err instanceof GatewayError ? err.toJSON() : err);
    const status = err instanceof GatewayError ? err.httpStatus : undefined;
    return {
      ok: false,
      error:
        status === 402
          ? "The AI service has run out of credits. Please try again later."
          : status === 429
            ? "The AI service is busy. Please try again in a moment."
            : "The photo check could not be completed. Please try again.",
    };
  }

  let parsed: z.infer<typeof resultSchema>;
  try {
    parsed = resultSchema.parse(JSON.parse(raw));
  } catch {
    console.error("injury parse failed");
    return { ok: false, error: "The photo check returned an unreadable result. Please try again." };
  }

  const urgency = RANK[rule.level] > RANK[parsed.urgency] ? rule.level : parsed.urgency;
  const specialty = specialties.includes(parsed.suggested_specialty) ? parsed.suggested_specialty : suggestSpecialty(data.description);

  const { data: row, error } = await supabase
    .from("assessments")
    .insert({
      user_id: userId,
      description: data.description,
      image_path: data.imagePath ?? null,
      urgency,
      summary: parsed.summary,
      observations: parsed.observations,
      cannot_determine: parsed.cannot_determine,
      next_steps: parsed.next_steps,
      first_aid: parsed.first_aid,
      warning_signs: parsed.warning_signs,
      suggested_specialty: specialty,
      model: CHAT_MODEL,
    })
    .select("id")
    .single();
  if (error) {
    console.error("injury save", error.message);
    return { ok: false, error: "The result could not be saved. Please try again." };
  }
  return { ok: true, id: row.id };
}
