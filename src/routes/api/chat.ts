import { createFileRoute } from "@tanstack/react-router";
import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";
import { z } from "zod";
import { CHAT_MODEL, assistantInstructions, emergencyReply, hasBangla } from "@/lib/assistant-prompt.server";
import { DEFAULT_EMERGENCY_NUMBER } from "@/lib/config";
import { userFromRequest } from "@/lib/supabase-public.server";
import { screenText } from "@/lib/triage";

const bodySchema = z.object({
  threadId: z.string().uuid(),
  message: z.string().trim().max(4000),
  imageDataUrl: z
    .string()
    .max(2_500_000)
    .regex(/^data:image\/(jpeg|png|webp);base64,/)
    .optional(),
  imagePath: z.string().max(300).optional(),
});

const text = (body: string, status: number) => new Response(body, { status, headers: { "content-type": "text/plain; charset=utf-8" } });

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const auth = await userFromRequest(request);
        if (!auth) return text("Please sign in to use the assistant.", 401);
        const { supabase, userId } = auth;

        const parsed = bodySchema.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return text("That message could not be read. Please try again.", 400);
        const { threadId, message, imageDataUrl, imagePath } = parsed.data;
        if (!message && !imageDataUrl) return text("Type a message or attach a photo.", 400);
        if (imagePath && !imagePath.startsWith(`${userId}/`)) return text("Invalid photo.", 400);

        const [{ data: thread }, { data: profile }, { data: settings }, { data: specs }] = await Promise.all([
          supabase.from("chat_threads").select("id,title").eq("id", threadId).maybeSingle(),
          supabase.from("profiles").select("is_active,consent_ai_processing").eq("id", userId).maybeSingle(),
          supabase.from("system_settings").select("value").eq("key", "emergency_number").maybeSingle(),
          supabase.from("specialties").select("name").order("name"),
        ]);
        if (!thread) return text("This conversation was not found.", 404);
        if (profile && !profile.is_active) return text("This account is suspended.", 403);
        if (profile && !profile.consent_ai_processing) {
          return text("AI processing is turned off in your privacy settings. Turn it on in your dashboard to chat.", 403);
        }
        const number = settings?.value?.trim() || DEFAULT_EMERGENCY_NUMBER;

        const triage = screenText(message);
        const { data: history } = await supabase
          .from("chat_messages")
          .select("role,content,image_path")
          .eq("thread_id", threadId)
          .order("created_at", { ascending: false })
          .limit(20);

        const { error: saveErr } = await supabase.from("chat_messages").insert({
          thread_id: threadId,
          user_id: userId,
          role: "user",
          content: message,
          image_path: imagePath ?? null,
          urgency: triage.level,
        });
        if (saveErr) {
          console.error("chat save user message", saveErr.message);
          return text("Your message could not be saved. Please try again.", 500);
        }
        const title = thread.title === "New conversation" && message ? message.slice(0, 60) : thread.title;
        await supabase.from("chat_threads").update({ title, updated_at: new Date().toISOString() }).eq("id", threadId);

        const saveAssistant = async (content: string) => {
          const { error } = await supabase
            .from("chat_messages")
            .insert({ thread_id: threadId, user_id: userId, role: "assistant", content, urgency: triage.level });
          if (error) console.error("chat save assistant message", error.message);
        };
        const headers = {
          "content-type": "text/plain; charset=utf-8",
          "cache-control": "no-store",
          "x-urgency": triage.level,
        };

        // Red flags never wait for the model: answer with the fixed emergency instruction.
        if (triage.level === "emergency") {
          const reply = emergencyReply(number, hasBangla(message));
          await saveAssistant(reply);
          return new Response(reply, { headers });
        }

        const past = (history ?? []).reverse().map((m) => ({
          role: m.role === "assistant" ? ("assistant" as const) : ("user" as const),
          content: m.content || (m.image_path ? "[The user attached a photo earlier]" : ""),
        }));
        const current = {
          role: "user" as const,
          content: [
            { type: "input_text" as const, text: message || "Please look at this photo of my injury." },
            ...(imageDataUrl ? [{ type: "input_image" as const, image_url: imageDataUrl, detail: "auto" as const }] : []),
          ],
        };

        let stream;
        try {
          stream = await streamResponse({
            model: CHAT_MODEL,
            instructions: assistantInstructions(number, (specs ?? []).map((s) => s.name)),
            input: [...past, current],
          });
        } catch (err) {
          console.error("chat gateway", err instanceof GatewayError ? err.toJSON() : err);
          const status = err instanceof GatewayError ? (err.httpStatus ?? 502) : 502;
          const msg =
            status === 402
              ? "The AI assistant has run out of credits. Please try again later."
              : status === 429
                ? "The assistant is busy right now. Please wait a moment and try again."
                : "The assistant could not answer just now. Please try again.";
          return text(msg, status === 402 || status === 429 ? status : 502);
        }

        const encoder = new TextEncoder();
        const body = new ReadableStream<Uint8Array>({
          async start(controller) {
            let full = "";
            let open = true;
            const push = (chunk: string) => {
              if (!open) return;
              try {
                controller.enqueue(encoder.encode(chunk));
              } catch {
                open = false; // reader left; keep consuming so the reply is still saved
              }
            };
            try {
              for await (const event of stream) {
                if (event.type === "response.output_text.delta") {
                  full += event.delta;
                  push(event.delta);
                }
              }
              if (!full.trim()) {
                full = "I couldn't produce an answer to that. Please rephrase, or see a healthcare professional if you are worried.";
                push(full);
              }
              await saveAssistant(full);
            } catch (err) {
              console.error("chat stream", err instanceof GatewayError ? err.toJSON() : err);
              const filtered = err instanceof GatewayError && err.remote?.code === "content_filter";
              const note = filtered
                ? "I can't help with that request."
                : `${full ? "\n\n" : ""}_The answer was interrupted. Please try again._`;
              push(filtered ? note : note);
              if (!filtered && full.trim()) await saveAssistant(full);
            } finally {
              if (open) controller.close();
            }
          },
        });
        return new Response(body, { headers });
      },
    },
  },
});
