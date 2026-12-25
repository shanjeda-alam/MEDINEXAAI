import { Link } from "@tanstack/react-router";
import { MapPin, Phone, Siren, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function EmergencyAlert({ number, onDismiss }: { number: string; onDismiss?: () => void }) {
  return (
    <div role="alert" className="relative rounded-3xl border-2 border-destructive bg-emergency-soft p-4 shadow-soft sm:p-5">
      {onDismiss && (
        <button type="button" onClick={onDismiss} aria-label="Dismiss emergency warning" className="absolute right-3 top-3 rounded-full p-1.5 text-destructive hover:bg-destructive/10">
          <X className="size-4" />
        </button>
      )}
      <p className="flex items-center gap-2 pr-8 font-display text-lg font-semibold text-destructive">
        <Siren className="size-5 shrink-0" aria-hidden="true" /> Possible emergency — act now
      </p>
      <p className="mt-1.5 text-sm">
        What you described may need immediate care. Call <strong>{number}</strong> or go to the nearest emergency department. Do not wait for the assistant.
      </p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <Button asChild variant="emergency" className="h-11">
          <a href={`tel:${number}`}><Phone aria-hidden="true" /> Call {number}</a>
        </Button>
        <Button asChild variant="outline" className="h-11 bg-card">
          <Link to="/emergency"><MapPin aria-hidden="true" /> Nearest emergency hospitals</Link>
        </Button>
      </div>
    </div>
  );
}
