import { Building2, Clock, Navigation, Phone, Siren } from "lucide-react";
import { DemoBadge } from "@/components/site/Disclaimer";
import { Button } from "@/components/ui/button";
import type { Hospital } from "@/lib/directory";
import { cn } from "@/lib/utils";
import { SaveHospitalButton } from "./SaveHospitalButton";

export function directionsUrl(h: Pick<Hospital, "latitude" | "longitude">) {
  return `https://www.google.com/maps/dir/?api=1&destination=${h.latitude},${h.longitude}`;
}

export function HospitalCard({
  hospital: h,
  distanceKm,
  selected,
  onSelect,
}: {
  hospital: Hospital;
  distanceKm: number;
  selected?: boolean;
  onSelect?: () => void;
}) {
  return (
    <article
      className={cn(
        "rounded-3xl border bg-card p-5 shadow-soft transition-shadow",
        selected && "border-primary/50 shadow-elevated",
      )}
    >
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <h3 className="text-base font-semibold leading-snug">
            {onSelect ? (
              <button type="button" onClick={onSelect} className="text-left hover:text-primary">
                {h.name}
              </button>
            ) : (
              h.name
            )}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">{h.address}</p>
        </div>
        <span className="shrink-0 rounded-full bg-accent px-3 py-1 text-sm font-semibold text-accent-foreground">
          {distanceKm < 10 ? distanceKm.toFixed(1) : Math.round(distanceKm)} km
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
        <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 font-medium capitalize">
          <Building2 className="size-3.5" aria-hidden="true" /> {h.facility_type}
        </span>
        {h.emergency_services && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emergency-soft px-2.5 py-1 font-medium text-destructive">
            <Siren className="size-3.5" aria-hidden="true" /> Emergency dept.
          </span>
        )}
        {h.is_demo && <DemoBadge />}
        <span className="ml-auto"><SaveHospitalButton hospitalId={h.id} name={h.name} /></span>
      </div>

      <p className="mt-3 text-sm">
        <span className="text-muted-foreground">Departments{h.is_demo ? " (not verified)" : ""}: </span>
        {h.departments.join(", ") || "Not listed"}
      </p>
      <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
        <Clock className="size-3.5" aria-hidden="true" />
        Source: {h.source} · {h.last_verified ? `Last updated ${new Date(h.last_verified).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}` : "Not yet verified"}
      </p>

      <div className="mt-4 grid grid-cols-2 gap-2">
        {h.phone ? (
          <Button asChild variant="outline" className="h-11">
            <a href={`tel:${h.phone.replace(/[^+\d]/g, "")}`} aria-label={`Call ${h.name}`}>
              <Phone aria-hidden="true" /> <span className="truncate">{h.phone}</span>
            </a>
          </Button>
        ) : (
          <Button variant="outline" className="h-11" disabled>No phone listed</Button>
        )}
        <Button asChild className="h-11">
          <a href={directionsUrl(h)} target="_blank" rel="noreferrer" aria-label={`Directions to ${h.name}`}>
            <Navigation aria-hidden="true" /> Directions
          </a>
        </Button>
      </div>
    </article>
  );
}
