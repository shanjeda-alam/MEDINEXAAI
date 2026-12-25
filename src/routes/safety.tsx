import { createFileRoute, Link } from "@tanstack/react-router";
import { PageBody, PageHeader } from "@/components/site/PageHeader";

const TITLE = "Privacy & Medical Disclaimer — Medinexa AI";
const DESC = "How Medinexa AI handles your information, and the limits of its preliminary health guidance.";

export const Route = createFileRoute("/safety")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SafetyPage,
});

function SafetyPage() {
  return (
    <>
      <PageHeader eyebrow="Safety & privacy" title="Privacy and medical disclaimer" description="Please read this before relying on anything Medinexa AI tells you." />
      <PageBody className="max-w-3xl space-y-8 [&_h2]:text-2xl [&_h2]:font-semibold [&_p]:mt-3 [&_p]:leading-relaxed [&_p]:text-muted-foreground [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5 [&_ul]:text-muted-foreground">
        <section id="medical-disclaimer" className="scroll-mt-24">
          <h2>Medical disclaimer</h2>
          <p>
            Medinexa AI provides general, preliminary and educational health information. It is not a medical device, it is not clinically validated, and it does not provide a diagnosis, a treatment plan or a prescription.
          </p>
          <ul>
            <li>AI answers can be incomplete or wrong. Always confirm with a qualified healthcare professional.</li>
            <li>Photo checks describe visible features only. They cannot assess depth, internal injury, fractures or infection.</li>
            <li>The safety screen matches known warning phrases and can miss an emergency. If you think it is serious, treat it as serious.</li>
            <li>Never delay or avoid emergency care because of something you read here.</li>
          </ul>
        </section>
        <section id="emergencies" className="scroll-mt-24">
          <h2>Emergencies</h2>
          <p>
            In Bangladesh, call <strong className="text-foreground">999</strong>. Elsewhere, call your local emergency number. See{" "}
            <Link to="/emergency" className="font-semibold text-primary underline underline-offset-2">Emergency assistance</Link> for warning signs and nearby emergency hospitals.
          </p>
        </section>
        <section id="directory" className="scroll-mt-24">
          <h2>Hospital and doctor information</h2>
          <p>
            Records marked “Demo data” are samples. Phone numbers, departments and consultation hours on those records are not verified, and no live bed or doctor availability is shown. An appointment is a request until the doctor confirms it.
          </p>
        </section>
        <section id="privacy" className="scroll-mt-24">
          <h2>Privacy</h2>
          <ul>
            <li>Your conversations, injury photos, assessments and appointments are stored against your account and are visible only to you.</li>
            <li>A doctor can see the appointments you request with them, including the reason you give.</li>
            <li>Administrators can manage accounts, the directory and appointments in order to run the service.</li>
            <li>Messages and photos you send to the assistant are processed by an AI model to produce a reply.</li>
            <li>Photos are resized on your device before upload, which removes embedded location data.</li>
            <li>Your location is used in your browser to measure distance to hospitals and is not saved.</li>
          </ul>
        </section>
        <section id="consent" className="scroll-mt-24">
          <h2>Your choices</h2>
          <p>You can review your history, delete past assessments and manage consent from your dashboard.</p>
        </section>
      </PageBody>
    </>
  );
}
