import { Link } from "@tanstack/react-router";
import { ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";

export function Disclaimer({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <p
      className={cn(
        "flex items-start gap-2 rounded-2xl border border-warning/40 bg-warning-soft px-3.5 py-2.5 text-xs leading-relaxed text-warning-foreground",
        className,
      )}
    >
      <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>
        Medinexa AI gives preliminary, educational guidance only. It does not diagnose, prescribe or
        replace a doctor.{" "}
        {!compact && (
          <>
            In an emergency, call your local emergency number now.{" "}
            <Link to="/safety" className="font-semibold underline underline-offset-2">
              Safety &amp; limitations
            </Link>
          </>
        )}
      </span>
    </p>
  );
}

export function DemoBadge({ children = "Demo data" }: { children?: string }) {
  return (
    <span className="inline-flex items-center rounded-full border border-warning/50 bg-warning-soft px-2 py-0.5 text-[11px] font-medium text-warning-foreground">
      {children}
    </span>
  );
}
