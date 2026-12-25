import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Bot,
  CalendarCheck,
  Camera,
  CheckCircle2,
  Lock,
  MapPin,
  MessageSquareText,
  Mic,
  ShieldCheck,
  Siren,
  Stethoscope,
  UserRoundSearch,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { Disclaimer } from "@/components/site/Disclaimer";
import { Reveal } from "@/components/site/Reveal";
import { Hero3D } from "@/components/three/Hero3D";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const TITLE = "Medinexa AI — Your Health, Smarter. Your Care, Closer.";
const DESC =
  "Meet your AI healthcare companion. Understand your symptoms, get preliminary health guidance, discover nearby hospitals, and connect with suitable doctors.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type Feature = {
  icon: LucideIcon;
  title: string;
  text: string;
  to: "/assistant" | "/injury-check" | "/emergency" | "/hospitals" | "/doctors" | "/book" | "/telehealth";
};

const FEATURES: Feature[] = [
  { icon: Bot, title: "AI Medical Assistant", text: "Describe how you feel in Bangla or English. The assistant asks follow-up questions and gives careful, preliminary guidance.", to: "/assistant" },
  { icon: Camera, title: "AI Injury Image Analysis", text: "Upload a photo of a wound, burn or swelling to get visible observations and first-aid education — never a confirmed diagnosis.", to: "/injury-check" },
  { icon: Siren, title: "Smart Emergency Assistance", text: "Red-flag symptoms interrupt the chat instantly and point you to emergency care and the nearest emergency hospital.", to: "/emergency" },
  { icon: MapPin, title: "Nearby Hospital Discovery", text: "Find government and private hospitals around you on a map, with distance, contacts and directions.", to: "/hospitals" },
  { icon: UserRoundSearch, title: "Intelligent Doctor Matching", text: "Get matched to the right specialty and browse doctors by hospital, location and consultation type.", to: "/doctors" },
  { icon: CalendarCheck, title: "Online Appointment Booking", text: "Pick a doctor, date and time slot, then follow your request from requested to confirmed.", to: "/book" },
  { icon: Mic, title: "Voice & Text Telehealth", text: "Speak or type to the assistant, hear answers read aloud and request a telehealth appointment.", to: "/telehealth" },
];

const STEPS = [
  { title: "Tell us about your health concern", text: "Type or speak what is bothering you, in Bangla or English." },
  { title: "AI asks relevant questions", text: "Where it hurts, how severe it is, how long it has lasted and what happened." },
  { title: "Upload a photo if needed", text: "For visible injuries, add a photo so the assistant can describe what it sees." },
  { title: "Receive preliminary guidance", text: "Get cautious next steps, first-aid education and warning signs to watch for." },
  { title: "Find suitable hospitals and doctors", text: "See nearby hospitals and doctors in the specialty that fits your concern." },
  { title: "Request an appointment or telehealth consultation", text: "Choose a time slot and send your request to the doctor." },
];

const FAQ = [
  { q: "Is Medinexa AI a replacement for a doctor?", a: "No. Medinexa AI offers preliminary, educational guidance to help you decide what to do next. It cannot examine you, diagnose a condition or prescribe treatment. Always see a qualified professional for medical decisions." },
  { q: "What happens if I describe an emergency?", a: "A built-in safety check looks for red-flag symptoms such as chest pain, trouble breathing or heavy bleeding before the AI replies. If one is found, the chat is interrupted with a clear emergency warning, the local emergency number and nearby emergency hospitals." },
  { q: "Can the AI diagnose an injury from a photo?", a: "No. It describes what is visible — such as redness, swelling or an open wound — states what cannot be determined from an image, and suggests how urgently to seek care." },
  { q: "Are the hospitals and doctors real and verified?", a: "The directory currently contains sample records, clearly labelled as demo data. Contact details and availability are not verified, and live availability is only shown when real scheduling data confirms it." },
  { q: "Which languages are supported?", a: "You can chat in Bangla or English. Voice input and read-aloud work in browsers that support them, with a text fallback everywhere else." },
  { q: "Who can see my health information?", a: "Your conversations, photos and appointments are private to your account. A doctor only sees the details of appointments you booked with them." },
];

function Index() {
  const [step, setStep] = useState(0);
  const current = STEPS[step] ?? STEPS[0];

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden bg-gradient-hero pt-24 sm:pt-28 lg:pt-32">
        <div className="mx-auto grid max-w-7xl items-center gap-6 px-4 pb-14 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:pb-24">
          <div className="relative z-10">
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium text-accent-foreground"
            >
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full rounded-full bg-secondary animate-pulse-ring" />
                <span className="relative inline-flex size-2 rounded-full bg-secondary" />
              </span>
              AI healthcare companion · বাংলা &amp; English
            </motion.p>
            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08, duration: 0.6 }}
              className="mt-5 text-balance text-[2.35rem] font-semibold leading-[1.08] sm:text-5xl lg:text-6xl"
            >
              Your Health, <span className="text-gradient">Smarter.</span>
              <br />
              Your Care, <span className="text-gradient">Closer.</span>
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.16, duration: 0.6 }}
              className="mt-5 max-w-xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg"
            >
              Meet your AI healthcare companion. Understand your symptoms, get preliminary health
              guidance, discover nearby hospitals, and connect with suitable doctors.
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.24, duration: 0.6 }}
              className="mt-7 flex flex-col gap-3 sm:flex-row"
            >
              <Button asChild variant="hero" size="xl">
                <Link to="/assistant">
                  <MessageSquareText aria-hidden="true" />
                  Talk to AI Assistant
                </Link>
              </Button>
              <Button asChild variant="glass" size="xl">
                <Link to="/hospitals">
                  <MapPin aria-hidden="true" />
                  Find Nearby Hospitals
                </Link>
              </Button>
            </motion.div>
            <Disclaimer className="mt-6 max-w-xl" />
          </div>

          <div className="relative h-[300px] sm:h-[400px] lg:h-[540px]">
            <Hero3D />
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 }}
              className="glass absolute bottom-3 left-0 hidden max-w-[220px] rounded-2xl p-3.5 sm:block animate-float"
            >
              <p className="flex items-center gap-2 text-xs font-semibold">
                <Stethoscope className="size-4 text-secondary" aria-hidden="true" /> Suggested specialty
              </p>
              <p className="mt-1 text-sm text-muted-foreground">Orthopedics · 3 doctors nearby</p>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.65 }}
              className="glass absolute right-0 top-4 hidden max-w-[210px] rounded-2xl p-3.5 sm:block animate-float [animation-delay:-3s]"
            >
              <p className="flex items-center gap-2 text-xs font-semibold">
                <ShieldCheck className="size-4 text-success" aria-hidden="true" /> Safety check first
              </p>
              <p className="mt-1 text-sm text-muted-foreground">Red-flag symptoms are screened before every reply.</p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="scroll-mt-20 py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <Reveal className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-secondary">Features</p>
            <h2 className="mt-2 text-balance text-3xl font-semibold sm:text-4xl">
              One companion, from first symptom to booked appointment
            </h2>
          </Reveal>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {FEATURES.map((f, i) => (
              <Reveal key={f.title} delay={(i % 4) * 0.06} className={cn(i === 0 && "sm:col-span-2 xl:col-span-2")}>
                <Link
                  to={f.to}
                  className={cn(
                    "tilt-card group flex h-full flex-col rounded-3xl border bg-card p-6 shadow-soft",
                    i === 0 && "bg-gradient-deep text-primary-foreground",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-12 items-center justify-center rounded-2xl",
                      i === 0 ? "bg-primary-foreground/15 text-cyan" : f.to === "/emergency" ? "bg-emergency-soft text-destructive" : "bg-accent text-primary",
                    )}
                  >
                    <f.icon className="size-6" aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 text-lg font-semibold">{f.title}</h3>
                  <p className={cn("mt-2 flex-1 text-sm leading-relaxed", i === 0 ? "text-primary-foreground/80" : "text-muted-foreground")}>
                    {f.text}
                  </p>
                  <span className={cn("mt-5 inline-flex items-center gap-1.5 text-sm font-semibold", i === 0 ? "text-cyan" : "text-primary")}>
                    Open <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="scroll-mt-20 bg-muted/60 py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <Reveal className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-secondary">How it works</p>
            <h2 className="mt-2 text-balance text-3xl font-semibold sm:text-4xl">Six steps to the right care</h2>
          </Reveal>
          <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_1.1fr] lg:gap-10">
            <ol className="relative space-y-2">
              {STEPS.map((s, i) => (
                <li key={s.title}>
                  <button
                    type="button"
                    onClick={() => setStep(i)}
                    aria-current={i === step ? "step" : undefined}
                    className={cn(
                      "grid w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-2xl border px-4 py-3.5 text-left transition-all",
                      i === step ? "border-primary/30 bg-card shadow-soft" : "border-transparent hover:bg-card/70",
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-10 items-center justify-center rounded-full font-display text-sm font-semibold transition-colors",
                        i === step ? "bg-gradient-primary text-primary-foreground" : i < step ? "bg-success-soft text-success" : "bg-accent text-accent-foreground",
                      )}
                    >
                      {i < step ? <CheckCircle2 className="size-5" aria-hidden="true" /> : i + 1}
                    </span>
                    <span className="min-w-0 font-medium">{s.title}</span>
                  </button>
                </li>
              ))}
            </ol>
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="relative overflow-hidden rounded-3xl bg-gradient-deep p-7 text-primary-foreground shadow-elevated sm:p-10"
            >
              <span className="pointer-events-none absolute -right-6 -top-10 font-display text-[11rem] font-bold leading-none text-primary-foreground/10">
                {step + 1}
              </span>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan">Step {step + 1} of {STEPS.length}</p>
              <h3 className="mt-3 max-w-md text-2xl font-semibold sm:text-3xl">{current?.title}</h3>
              <p className="mt-4 max-w-md text-primary-foreground/80">{current?.text}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button
                  variant="secondary"
                  onClick={() => setStep((s) => (s + 1) % STEPS.length)}
                >
                  {step === STEPS.length - 1 ? "Start over" : "Next step"} <ArrowRight aria-hidden="true" />
                </Button>
                <Button asChild variant="glass" className="bg-primary-foreground/10 text-primary-foreground hover:bg-primary-foreground/20">
                  <Link to="/assistant">Try it now</Link>
                </Button>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* TRUST */}
      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <Reveal className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-secondary">Trust &amp; safety</p>
            <h2 className="mt-2 text-balance text-3xl font-semibold sm:text-4xl">Honest about what AI can and cannot do</h2>
          </Reveal>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {[
              { icon: Siren, title: "Emergencies come first", text: "A rule-based safety screen runs before the AI answers, so urgent warnings are never delayed by analysis." },
              { icon: ShieldCheck, title: "Guidance, not diagnosis", text: "Every answer is preliminary. Photo checks describe what is visible and state clearly what cannot be determined." },
              { icon: Lock, title: "Private by design", text: "Your chats, photos and bookings belong to your account. Demo and unverified information is always labelled." },
            ].map((t, i) => (
              <Reveal key={t.title} delay={i * 0.08}>
                <div className="glass h-full rounded-3xl p-6">
                  <t.icon className="size-7 text-secondary" aria-hidden="true" />
                  <h3 className="mt-4 text-lg font-semibold">{t.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <p className="mt-6 text-sm text-muted-foreground">
            Read the full{" "}
            <Link to="/safety" className="font-semibold text-primary underline underline-offset-2">
              privacy notice and medical disclaimer
            </Link>
            .
          </p>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-20 bg-muted/60 py-16 sm:py-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <Reveal>
            <h2 className="text-center text-3xl font-semibold sm:text-4xl">Questions, answered</h2>
          </Reveal>
          <Accordion type="single" collapsible className="mt-8 space-y-3">
            {FAQ.map((f) => (
              <AccordionItem key={f.q} value={f.q} className="rounded-2xl border bg-card px-5 shadow-soft">
                <AccordionTrigger className="text-left text-base font-medium">{f.q}</AccordionTrigger>
                <AccordionContent className="text-sm leading-relaxed text-muted-foreground">{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* CTA */}
      <section className="pt-16 sm:pt-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <Reveal>
            <div className="relative overflow-hidden rounded-[2rem] bg-gradient-primary px-6 py-12 text-center text-primary-foreground shadow-glow sm:px-12 sm:py-16">
              <h2 className="mx-auto max-w-2xl text-balance text-3xl font-semibold sm:text-4xl">
                Not sure what your symptoms mean? Start with a conversation.
              </h2>
              <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
                <Button asChild size="xl" variant="secondary" className="bg-card text-primary hover:bg-card/90">
                  <Link to="/assistant">Talk to AI Assistant</Link>
                </Button>
                <Button asChild size="xl" variant="glass" className="bg-primary-foreground/10 text-primary-foreground hover:bg-primary-foreground/20">
                  <Link to="/auth" search={{ mode: "signup" }}>Create a free account</Link>
                </Button>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
