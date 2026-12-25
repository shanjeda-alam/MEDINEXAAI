import { errorMessage } from "@/lib/utils";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, type ErrorComponentProps } from "@tanstack/react-router";
import { AlertTriangle, LocateFixed, Phone, Siren } from "lucide-react";
import { useMemo, useState } from "react";
import { HospitalCard } from "@/components/hospitals/HospitalCard";
import { HospitalMap } from "@/components/hospitals/HospitalMap";
import { PageBody, PageHeader } from "@/components/site/PageHeader";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useEmergencyNumber } from "@/hooks/use-emergency-number";
import { useOrigin } from "@/hooks/use-origin";
import { hospitalsQuery } from "@/lib/directory";
import { haversineKm } from "@/lib/slots";
import { RED_FLAGS, screenText, type TriageResult } from "@/lib/triage";

const TITLE = "Emergency Assistance — Medinexa AI";
const DESC = "Red-flag symptom check, the local emergency number and the nearest hospitals with an emergency department.";

export const Route = createFileRoute("/emergency")({
  loader: ({ context }) => context.queryClient.ensureQueryData(hospitalsQuery),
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
  component: EmergencyPage,
  errorComponent: ({ error }: ErrorComponentProps) => <PageHeader tone="emergency" title="Call your local emergency number" description={errorMessage(error)} />,
  notFoundComponent: () => <PageHeader title="Not found" />,
});

function EmergencyPage() {
  const { data: hospitals } = useSuspenseQuery(hospitalsQuery);
  const number = useEmergencyNumber();
  const { origin, locate, locating } = useOrigin();
  const [text, setText] = useState("");
  const [result, setResult] = useState<TriageResult | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  const nearest = useMemo(
    () =>
      hospitals
        .filter((h) => h.emergency_services)
        .map((h) => ({ h, km: haversineKm(origin, { lat: h.latitude, lng: h.longitude }) }))
        .sort((a, b) => a.km - b.km)
        .slice(0, 5),
    [hospitals, origin],
  );
  const mapHospitals = useMemo(() => nearest.map((n) => n.h), [nearest]);

  return (
    <>
      <PageHeader
        tone="emergency"
        eyebrow="Emergency assistance"
        title="If this could be life-threatening, call now"
        description="Do not wait for an AI answer. Call the emergency number or go to the nearest emergency department."
      >
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button asChild variant="emergency" size="xl" className="h-14 text-lg">
            <a href={`tel:${number}`}>
              <Phone aria-hidden="true" /> Call {number}
            </a>
          </Button>
          <Button variant="outline" size="xl" className="h-14" onClick={locate} disabled={locating}>
            <LocateFixed aria-hidden="true" /> {locating ? "Locating…" : "Find emergency hospitals near me"}
          </Button>
        </div>
      </PageHeader>

      <PageBody className="space-y-10">
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border bg-card p-6 shadow-soft">
            <h2 className="text-xl font-semibold">Check for red-flag symptoms</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Describe what is happening, in English or Bangla. This quick rule-based check looks for warning signs. It is not a diagnosis.
            </p>
            <form
              className="mt-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (text.trim()) setResult(screenText(text));
              }}
            >
              <Label htmlFor="em-text">What is happening?</Label>
              <Textarea
                id="em-text"
                className="mt-1.5 min-h-24 rounded-2xl"
                placeholder="e.g. My father has chest pain and is sweating"
                value={text}
                onChange={(e) => { setText(e.target.value); setResult(null); }}
              />
              <Button type="submit" className="mt-3 h-11" disabled={!text.trim()}>
                Check symptoms
              </Button>
            </form>

            <div aria-live="assertive" className="mt-4">
              {result?.level === "emergency" && (
                <div role="alert" className="rounded-2xl border-2 border-destructive bg-emergency-soft p-4">
                  <p className="flex items-center gap-2 font-semibold text-destructive">
                    <Siren className="size-5" aria-hidden="true" /> Possible emergency
                  </p>
                  <p className="mt-2 text-sm">
                    What you described may be a medical emergency. Call <strong>{number}</strong> now or go to the nearest emergency department. Do not wait.
                  </p>
                  <Button asChild variant="emergency" className="mt-3 h-11">
                    <a href={`tel:${number}`}><Phone aria-hidden="true" /> Call {number}</a>
                  </Button>
                </div>
              )}
              {result?.level === "urgent" && (
                <div role="alert" className="rounded-2xl border border-warning bg-warning-soft p-4 text-warning-foreground">
                  <p className="flex items-center gap-2 font-semibold">
                    <AlertTriangle className="size-5" aria-hidden="true" /> Needs prompt medical attention
                  </p>
                  <p className="mt-2 text-sm">
                    This may need to be seen by a doctor today. If it gets worse, or any red-flag sign appears, call {number}.
                  </p>
                </div>
              )}
              {result?.level === "non_urgent" && (
                <div className="rounded-2xl border bg-muted p-4">
                  <p className="font-semibold">No red-flag words found</p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    This check only matches known warning phrases, so it can miss things. If you are worried, treat it as urgent. You can also{" "}
                    <Link to="/assistant" className="font-semibold text-primary underline underline-offset-2">talk to the AI assistant</Link>.
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="rounded-3xl border border-destructive/25 bg-card p-6 shadow-soft">
            <h2 className="text-xl font-semibold">Call {number} immediately for</h2>
            <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {RED_FLAGS.map((f) => (
                <li key={f} className="flex items-start gap-2 text-sm">
                  <span className="mt-1.5 size-2 shrink-0 rounded-full bg-destructive" aria-hidden="true" />
                  {f}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section>
          <h2 className="text-2xl font-semibold">Nearest hospitals with an emergency department</h2>
          <p className="mt-1 text-sm text-muted-foreground" aria-live="polite">
            Measured from {origin.label}. Sample directory data — call ahead where possible; availability is not verified.
          </p>
          <div className="mt-5 grid gap-6 lg:grid-cols-2">
            <div className="h-[300px] overflow-hidden rounded-3xl border shadow-soft lg:h-auto lg:min-h-[420px]">
              <HospitalMap hospitals={mapHospitals} origin={origin} selectedId={selected} onSelect={setSelected} className="size-full" />
            </div>
            <ul className="space-y-4">
              {nearest.map(({ h, km }) => (
                <li key={h.id}>
                  <HospitalCard hospital={h} distanceKm={km} selected={selected === h.id} onSelect={() => setSelected(h.id)} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      </PageBody>
    </>
  );
}
