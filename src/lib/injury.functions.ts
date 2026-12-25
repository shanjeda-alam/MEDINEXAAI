import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { analyseInjury } from "./injury.server";

const input = z.object({
  description: z.string().trim().max(2000),
  imageDataUrl: z
    .string()
    .max(2_500_000)
    .regex(/^data:image\/(jpeg|png|webp);base64,/)
    .optional(),
  imagePath: z.string().max(300).optional(),
});

export const runInjuryAssessment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => input.parse(d))
  .handler(async ({ data, context }) => analyseInjury(context.supabase, context.userId, data));
