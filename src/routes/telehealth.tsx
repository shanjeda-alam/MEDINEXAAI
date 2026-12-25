import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarPlus, Keyboard, MessageSquareText, Mic, Video, Volume2 } from "lucide-react";
import { useEffect, useState } from "react";
import { PageBody, PageHeader } from "@/components/site/PageHeader";
import { Reveal } from "@/components/site/Reveal";
import { Button } from "@/components/ui/button";

const TITLE = "Voice & Text Telehealth — Medinexa AI";
const DESC = "Speak or type to the AI assistant in Bangla or English, hear answers read aloud, and request a telehealth appointment with a doctor.";

export const Route = createFileRoute("/telehealth")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TelehealthPage,
});

function TelehealthPage() {
  const [support, setSupport] = useState<{ stt: boolean; tts: boolean } | null>(null);
  useEffect(() => {
    setSupport({
      stt: "SpeechRecognition" in window || "webkitSpeechRecognition" in window,
      tts: "speechSynthesis" in window,
    });
  }, []);

  return (
    <>
      <PageHeader eyebrow="Telehealth" title="Care by voice or text, wherever you are" description={DESC}>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button asChild variant="hero" size="xl">
            <Link to="/assistant" search={{ voice: true }}><Mic aria-hidden="true" /> Start a voice conversation</Link>
          </Button>
          <Button asChild variant="glass" size="xl">
            <Link to="/assistant"><MessageSquareText aria-hidden="true" /> Chat by text</Link>
          </Button>
        </div>
      </PageHeader>
      <PageBody className="space-y-8">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            { icon: Mic, t: "Speak your symptoms", d: "Tap Speak, allow the microphone, and talk in Bangla or English. Your words appear as text you can edit before sending." },
            { icon: Volume2, t: "Hear the answer", d: "Turn on read aloud, or tap Listen on any reply, to have the guidance spoken to you." },
            { icon: Keyboard, t: "Always a text fallback", d: "If your browser has no voice support or the microphone is blocked, typing works exactly the same." },
          ].map((f, i) => (
            <Reveal key={f.t} delay={i * 0.06}>
              <div className="h-full rounded-3xl border bg-card p-6 shadow-soft">
                <f.icon className="size-7 text-secondary" aria-hidden="true" />
                <h2 className="mt-4 text-lg font-semibold">{f.t}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.d}</p>
              </div>
            </Reveal>
          ))}
        </div>

        <section className="rounded-3xl border bg-card p-6 shadow-soft" aria-live="polite">
          <h2 className="text-lg font-semibold">Voice support in this browser</h2>
          {support === null ? (
            <p className="mt-2 text-sm text-muted-foreground">Checking…</p>
          ) : (
            <ul className="mt-3 space-y-2 text-sm">
              <li><span className={support.stt ? "font-semibold text-success" : "font-semibold text-warning-foreground"}>{support.stt ? "Available" : "Not available"}</span> — voice input (speech to text). Bangla recognition depends on your browser and device.</li>
              <li><span className={support.tts ? "font-semibold text-success" : "font-semibold text-warning-foreground"}>{support.tts ? "Available" : "Not available"}</span> — read aloud (text to speech). A Bangla voice is used when your device has one.</li>
            </ul>
          )}
        </section>

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-3xl bg-gradient-deep p-6 text-primary-foreground shadow-elevated sm:p-8">
            <CalendarPlus className="size-8 text-cyan" aria-hidden="true" />
            <h2 className="mt-4 text-2xl font-semibold">Request a telehealth appointment</h2>
            <p className="mt-2 text-primary-foreground/80">Browse doctors who offer remote consultations and send a request for a time that suits you.</p>
            <Button asChild size="xl" variant="secondary" className="mt-6 bg-card text-primary hover:bg-card/90">
              <Link to="/doctors" search={{ mode: "telehealth" }}>Find telehealth doctors</Link>
            </Button>
          </section>
          <section className="rounded-3xl border border-dashed p-6 sm:p-8">
            <Video className="size-8 text-muted-foreground" aria-hidden="true" />
            <h2 className="mt-4 text-2xl font-semibold">Live video calls</h2>
            <p className="mt-1 inline-flex rounded-full bg-warning-soft px-3 py-1 text-xs font-semibold text-warning-foreground">Not available yet · integration required</p>
            <p className="mt-3 text-muted-foreground">
              Medinexa AI does not place live video or audio calls to doctors. The voice feature talks to the AI assistant only. A confirmed telehealth appointment means the doctor will arrange how to connect with you.
            </p>
          </section>
        </div>
      </PageBody>
    </>
  );
}
