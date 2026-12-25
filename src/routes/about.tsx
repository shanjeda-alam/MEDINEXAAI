import { createFileRoute, Link } from "@tanstack/react-router";
import { HeartPulse, Languages, MapPinned, ShieldCheck } from "lucide-react";
import { PageBody, PageHeader } from "@/components/site/PageHeader";
import { Reveal } from "@/components/site/Reveal";
import { Button } from "@/components/ui/button";

const TITLE = "About Medinexa AI";
const DESC = "Medinexa AI helps people in Bangladesh understand symptoms, find hospitals and reach suitable doctors, with clear limits on what AI can do.";

export const Route = createFileRoute("/about")({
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
  component: AboutPage,
});

const VALUES = [
  { icon: HeartPulse, title: "Care, closer", text: "From a first question to a booked appointment in one place, on any phone." },
  { icon: Languages, title: "Bangla and English", text: "Describe symptoms the way you naturally would, by typing or speaking." },
  { icon: MapPinned, title: "Built for Bangladesh", text: "Government and private hospitals, local specialties and the national emergency number." },
  { icon: ShieldCheck, title: "Safety over cleverness", text: "A fixed safety screen runs before the AI, and every limit is stated plainly." },
];

function AboutPage() {
  return (
    <>
      <PageHeader
        eyebrow="About"
        title="Health guidance that knows its limits"
        description="Medinexa AI is a digital health navigation companion. It helps you understand what you are feeling, decide how urgently to act, and find the right place and person for care."
      />
      <PageBody>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {VALUES.map((v, i) => (
            <Reveal key={v.title} delay={i * 0.06}>
              <div className="h-full rounded-3xl border bg-card p-6 shadow-soft">
                <v.icon className="size-7 text-secondary" aria-hidden="true" />
                <h2 className="mt-4 text-lg font-semibold">{v.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{v.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          <section className="rounded-3xl border bg-card p-6 shadow-soft sm:p-8">
            <h2 className="text-2xl font-semibold">What Medinexa AI does</h2>
            <ul className="mt-4 space-y-3 text-muted-foreground">
              <li>Asks about your symptoms and gives cautious, preliminary guidance.</li>
              <li>Describes what is visible in an injury photo and shares first-aid education.</li>
              <li>Spots red-flag symptoms and directs you to emergency care straight away.</li>
              <li>Shows nearby hospitals and doctors in a fitting specialty.</li>
              <li>Lets you request in-person or telehealth appointments.</li>
            </ul>
          </section>
          <section className="rounded-3xl border border-warning/40 bg-warning-soft p-6 text-warning-foreground sm:p-8">
            <h2 className="text-2xl font-semibold">What it does not do</h2>
            <ul className="mt-4 space-y-3">
              <li>It does not diagnose conditions or prescribe medicine.</li>
              <li>It is not clinically validated and is not a medical device.</li>
              <li>The hospital and doctor directory currently holds sample records; contact details and availability are not verified.</li>
              <li>Live video consultations are not available yet.</li>
            </ul>
            <Button asChild variant="outline" className="mt-6 h-11 bg-card">
              <Link to="/safety">Read safety &amp; limitations</Link>
            </Button>
          </section>
        </div>
      </PageBody>
    </>
  );
}
