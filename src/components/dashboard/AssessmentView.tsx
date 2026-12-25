import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Phone, Stethoscope } from "lucide-react";
import { Disclaimer } from "@/components/site/Disclaimer";
import { Button } from "@/components/ui/button";
import { useEmergencyNumber } from "@/hooks/use-emergency-number";
import { signedPhotoUrl } from "@/lib/image";
import { UrgencyBadge } from "./StatusBadge";

export type Assessment = {
  id: string;
  description: string;
  image_path: string | null;
  urgency: string;
  summary: string;
  observations: string[];
  cannot_determine: string[];
  next_steps: string[];
  first_aid: string[];
  warning_signs: string[];
  suggested_specialty: string | null;
  created_at: string;
};

export const ASSESSMENT_COLUMNS =
  "id,description,image_path,urgency,summary,observations,cannot_determine,next_steps,first_aid,warning_signs,suggested_specialty,created_at";

function Section({ title, items, tone }: { title: string; items: string[]; tone?: "warn" }) {
  if (items.length === 0) return null;
  return (
    <section className={tone === "warn" ? "rounded-2xl border border-warning/40 bg-warning-soft p-4 text-warning-foreground" : "rounded-2xl border p-4"}>
      <h3 className="font-semibold">{title}</h3>
      <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm">
        {items.map((i) => <li key={i}>{i}</li>)}
      </ul>
    </section>
  );
}

export function AssessmentView({ assessment: a }: { assessment: Assessment }) {
  const number = useEmergencyNumber();
  const { data: photo } = useQuery({
    queryKey: ["photo", a.image_path],
    enabled: Boolean(a.image_path),
    staleTime: 50 * 60_000,
    queryFn: () => signedPhotoUrl(a.image_path ?? ""),
  });
  return (
    <div className="space-y-4">
      {a.urgency === "emergency" && (
        <div role="alert" className="rounded-2xl border-2 border-destructive bg-emergency-soft p-4">
          <p className="font-semibold text-destructive">This may be an emergency. Call {number} or go to an emergency department now.</p>
          <Button asChild variant="emergency" className="mt-3 h-11"><a href={`tel:${number}`}><Phone aria-hidden="true" /> Call {number}</a></Button>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-[auto_minmax(0,1fr)]">
        {photo && <img src={photo} alt="Injury photo you uploaded" className="max-h-52 w-full rounded-2xl object-cover sm:w-52" />}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <UrgencyBadge urgency={a.urgency} />
            <span className="text-xs text-muted-foreground">Preliminary · not a diagnosis</span>
          </div>
          <p className="mt-2">{a.summary}</p>
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <Section title="Possible observations" items={a.observations} />
        <Section title="What cannot be determined" items={a.cannot_determine} />
        <Section title="Recommended next steps" items={a.next_steps} />
        <Section title="First-aid education" items={a.first_aid} />
      </div>
      <Section title="Get care immediately if" items={a.warning_signs} tone="warn" />
      {a.suggested_specialty && (
        <Button asChild className="h-11">
          <Link to="/doctors" search={{ specialty: a.suggested_specialty }}><Stethoscope aria-hidden="true" /> Find {a.suggested_specialty} doctors</Link>
        </Button>
      )}
      <Disclaimer />
    </div>
  );
}
