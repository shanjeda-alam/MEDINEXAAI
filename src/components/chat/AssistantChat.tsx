import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { ChatStatus } from "ai";
import { ImagePlus, MapPin, Mic, MicOff, Stethoscope, Volume2, VolumeX, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Conversation, ConversationContent, ConversationScrollButton } from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputButton,
  PromptInputFooter,
  PromptInputHeader,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { Suggestion, Suggestions } from "@/components/ai-elements/suggestion";
import { Disclaimer } from "@/components/site/Disclaimer";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useEmergencyNumber } from "@/hooks/use-emergency-number";
import { useSpeechInput, useSpeechOutput, type SpeechLang } from "@/hooks/use-speech";
import { supabase } from "@/integrations/supabase/client";
import { prepareImage, signedPhotoUrl, uploadInjuryPhoto, type PreparedImage } from "@/lib/image";
import { screenText } from "@/lib/triage";
import { cn } from "@/lib/utils";
import { AssistantAvatar } from "./AssistantAvatar";
import { EmergencyAlert } from "./EmergencyAlert";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  image_path: string | null;
  urgency: string | null;
  /** Local preview for a photo sent in this session. */
  preview?: string;
};

const SUGGESTIONS = [
  "I twisted my ankle and it is swollen",
  "I have had a fever for two days",
  "আমার মাথা ব্যথা করছে",
  "I have a skin rash that itches",
];

const SPECIALTY_LINE = /\n?\s*Suggested specialty:\s*(.+?)\s*$/i;

export function splitSpecialty(text: string): { body: string; specialty: string | null } {
  const m = SPECIALTY_LINE.exec(text);
  if (!m) return { body: text, specialty: null };
  return { body: text.slice(0, m.index).trimEnd(), specialty: (m[1] ?? "").replace(/[.*_]/g, "").trim() || null };
}

export function AssistantChat({ threadId, autoSpeak = false }: { threadId: string; autoSpeak?: boolean }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const number = useEmergencyNumber();
  const [text, setText] = useState("");
  const [image, setImage] = useState<PreparedImage | null>(null);
  const [status, setStatus] = useState<ChatStatus>("ready");
  const [pending, setPending] = useState<ChatMessage[]>([]);
  const [emergency, setEmergency] = useState(false);
  const [lang, setLang] = useState<SpeechLang>("en-US");
  const [readAloud, setReadAloud] = useState(autoSpeak);
  const fileRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const { data: saved = [], isLoading } = useQuery({
    queryKey: ["chat", threadId],
    queryFn: async (): Promise<ChatMessage[]> => {
      const { data, error } = await supabase
        .from("chat_messages")
        .select("id,role,content,image_path,urgency")
        .eq("thread_id", threadId)
        .order("created_at");
      if (error) throw error;
      return data.map((m) => ({ ...m, role: m.role === "assistant" ? "assistant" : "user" }));
    },
  });

  const speech = useSpeechInput(lang, (heard) => setText((t) => (t ? `${t} ${heard}` : heard)));
  const voice = useSpeechOutput();

  useEffect(() => {
    if (status === "ready") textareaRef.current?.focus();
  }, [status, threadId]);

  useEffect(() => {
    if (speech.error) toast.error(speech.error);
  }, [speech.error]);

  const messages = [...saved, ...pending];

  const send = useCallback(
    async (raw: string) => {
      const message = raw.trim();
      if ((!message && !image) || status === "submitted" || status === "streaming" || !user) return;
      speech.stop();
      voice.stop();

      // The safety screen runs here first, so an emergency warning never waits for the network or the AI.
      if (screenText(message).level === "emergency") setEmergency(true);

      const attached = image;
      setText("");
      setImage(null);
      setStatus("submitted");
      const localUser: ChatMessage = {
        id: `local-u-${Date.now()}`,
        role: "user",
        content: message,
        image_path: null,
        urgency: null,
        ...(attached ? { preview: attached.dataUrl } : {}),
      };
      setPending([localUser]);

      try {
        const imagePath = attached ? await uploadInjuryPhoto(user.id, attached.blob) : undefined;
        const { data: session } = await supabase.auth.getSession();
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "content-type": "application/json", authorization: `Bearer ${session.session?.access_token ?? ""}` },
          body: JSON.stringify({ threadId, message, ...(attached ? { imageDataUrl: attached.dataUrl, imagePath } : {}) }),
        });
        if (!res.ok || !res.body) throw new Error((await res.text().catch(() => "")) || "The assistant could not answer. Please try again.");
        if (res.headers.get("x-urgency") === "emergency") setEmergency(true);

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let full = "";
        const assistantId = `local-a-${Date.now()}`;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          full += decoder.decode(value, { stream: true });
          setStatus("streaming");
          setPending([localUser, { id: assistantId, role: "assistant", content: full, image_path: null, urgency: null }]);
        }
        await queryClient.invalidateQueries({ queryKey: ["chat", threadId] });
        void queryClient.invalidateQueries({ queryKey: ["threads"] });
        setPending([]);
        setStatus("ready");
        if (readAloud && full) voice.speak(assistantId, splitSpecialty(full).body);
      } catch (err) {
        await queryClient.invalidateQueries({ queryKey: ["chat", threadId] });
        setPending([]);
        setText(message);
        setImage(attached);
        setStatus("ready");
        toast.error(err instanceof Error ? err.message : "The assistant could not answer. Please try again.");
      }
    },
    [image, status, user, speech, voice, threadId, queryClient, readAloud],
  );

  async function onPick(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    try {
      setImage(await prepareImage(file));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "That photo could not be used.");
    }
    if (fileRef.current) fileRef.current.value = "";
  }

  const busy = status === "submitted" || status === "streaming";

  return (
    <div className="flex h-full min-h-0 flex-col">
      <Conversation className="min-h-0 flex-1">
        <ConversationContent className="mx-auto w-full max-w-3xl gap-6 px-3 py-6 sm:px-6">
          {isLoading ? (
            <Shimmer>Loading conversation…</Shimmer>
          ) : messages.length === 0 ? (
            <div className="flex flex-col items-center py-6 text-center sm:py-12">
              <AssistantAvatar size="lg" pulse />
              <h2 className="mt-6 text-2xl font-semibold sm:text-3xl">How are you feeling today?</h2>
              <p className="mt-2 max-w-md text-sm text-muted-foreground">
                Tell me what is bothering you in Bangla or English. I'll ask a few questions, then share careful, preliminary guidance.
              </p>
              <Suggestions className="mt-6">
                {SUGGESTIONS.map((s) => (
                  <Suggestion key={s} suggestion={s} onClick={(v) => void send(v)} className="h-10 bg-card" />
                ))}
              </Suggestions>
            </div>
          ) : (
            messages.map((m) => (
              <ChatBubble
                key={m.id}
                message={m}
                speaking={voice.speakingId === m.id}
                canSpeak={voice.supported}
                onSpeak={() => (voice.speakingId === m.id ? voice.stop() : voice.speak(m.id, splitSpecialty(m.content).body))}
              />
            ))
          )}
          {status === "submitted" && (
            <div className="flex items-center gap-3" role="status">
              <AssistantAvatar size="sm" pulse />
              <Shimmer>Reading your message…</Shimmer>
            </div>
          )}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <div className="border-t bg-background/80 px-3 pb-3 pt-3 backdrop-blur sm:px-6">
        <div className="mx-auto w-full max-w-3xl space-y-3">
          {emergency && <EmergencyAlert number={number} onDismiss={() => setEmergency(false)} />}
          <PromptInput onSubmit={() => void send(text)} className="rounded-3xl shadow-soft">
            {image && (
              <PromptInputHeader className="px-3 pt-3">
                <div className="relative">
                  <img src={image.dataUrl} alt="Photo ready to send" className="size-20 rounded-2xl object-cover" />
                  <button
                    type="button"
                    onClick={() => setImage(null)}
                    aria-label="Remove photo"
                    className="absolute -right-2 -top-2 flex size-6 items-center justify-center rounded-full bg-foreground text-background"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              </PromptInputHeader>
            )}
            <PromptInputTextarea
              ref={textareaRef}
              value={speech.listening && speech.interim ? `${text} ${speech.interim}`.trim() : text}
              onChange={(e) => setText(e.target.value)}
              placeholder={speech.listening ? "Listening… speak now, then edit if needed" : "Describe your symptoms… / আপনার সমস্যা লিখুন…"}
              aria-label="Message to the AI assistant"
              className="min-h-14 text-base"
              maxLength={4000}
            />
            <PromptInputFooter>
              <PromptInputTools>
                <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => void onPick(e.target.files)} />
                <PromptInputButton onClick={() => fileRef.current?.click()} aria-label={image ? "Replace photo" : "Attach injury photo"} disabled={busy}>
                  <ImagePlus className="size-4" />
                  <span className="hidden sm:inline">{image ? "Replace" : "Photo"}</span>
                </PromptInputButton>
                {speech.supported ? (
                  <PromptInputButton
                    onClick={() => (speech.listening ? speech.stop() : speech.start())}
                    aria-label={speech.listening ? "Stop voice input" : "Start voice input"}
                    aria-pressed={speech.listening}
                    className={cn(speech.listening && "bg-destructive text-destructive-foreground hover:bg-destructive/90 hover:text-destructive-foreground")}
                    disabled={busy}
                  >
                    {speech.listening ? <MicOff className="size-4" /> : <Mic className="size-4" />}
                    <span className="hidden sm:inline">{speech.listening ? "Stop" : "Speak"}</span>
                  </PromptInputButton>
                ) : (
                  <span className="px-2 text-xs text-muted-foreground">Voice input isn't available in this browser</span>
                )}
                {speech.supported && (
                  <PromptInputButton onClick={() => setLang((l) => (l === "en-US" ? "bn-BD" : "en-US"))} aria-label={`Voice language: ${lang === "en-US" ? "English" : "Bangla"}. Switch`} disabled={speech.listening}>
                    {lang === "en-US" ? "EN" : "বাংলা"}
                  </PromptInputButton>
                )}
                {voice.supported && (
                  <PromptInputButton onClick={() => { if (readAloud) voice.stop(); setReadAloud((v) => !v); }} aria-label={readAloud ? "Turn off read aloud" : "Read answers aloud"} aria-pressed={readAloud}>
                    {readAloud ? <Volume2 className="size-4 text-secondary" /> : <VolumeX className="size-4" />}
                  </PromptInputButton>
                )}
              </PromptInputTools>
              <PromptInputSubmit status={status} disabled={busy || (!text.trim() && !image)} className="rounded-full" />
            </PromptInputFooter>
          </PromptInput>
          <Disclaimer compact className="border-0 bg-transparent px-1 py-0 text-[11px] text-muted-foreground" />
        </div>
      </div>
    </div>
  );
}

function ChatBubble({ message: m, speaking, canSpeak, onSpeak }: { message: ChatMessage; speaking: boolean; canSpeak: boolean; onSpeak: () => void }) {
  const { body, specialty } = m.role === "assistant" ? splitSpecialty(m.content) : { body: m.content, specialty: null };
  const { data: photo } = useQuery({
    queryKey: ["photo", m.image_path],
    enabled: Boolean(m.image_path) && !m.preview,
    staleTime: 50 * 60_000,
    queryFn: () => signedPhotoUrl(m.image_path ?? ""),
  });
  const src = m.preview ?? photo;

  if (m.role === "user") {
    return (
      <Message from="user">
        <MessageContent className="group-[.is-user]:rounded-3xl group-[.is-user]:rounded-br-md group-[.is-user]:bg-primary group-[.is-user]:text-primary-foreground text-[15px]">
          {src && <img src={src} alt="Photo you attached" className="max-h-56 rounded-2xl object-cover" />}
          {body && <p className="whitespace-pre-wrap">{body}</p>}
        </MessageContent>
      </Message>
    );
  }
  return (
    <Message from="assistant" className="max-w-full">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
        <AssistantAvatar size="sm" />
        <div className="min-w-0">
          <MessageContent className="text-[15px] leading-relaxed">
            <MessageResponse>{body}</MessageResponse>
          </MessageContent>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {specialty && (
              <>
                <Button asChild size="sm" className="h-9">
                  <Link to="/doctors" search={{ specialty }}><Stethoscope aria-hidden="true" /> Find {specialty} doctors</Link>
                </Button>
                <Button asChild size="sm" variant="outline" className="h-9">
                  <Link to="/hospitals"><MapPin aria-hidden="true" /> Nearby hospitals</Link>
                </Button>
              </>
            )}
            {canSpeak && body && (
              <Button size="sm" variant="ghost" className="h-9 text-muted-foreground" onClick={onSpeak}>
                {speaking ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />} {speaking ? "Stop" : "Listen"}
              </Button>
            )}
          </div>
        </div>
      </div>
    </Message>
  );
}
