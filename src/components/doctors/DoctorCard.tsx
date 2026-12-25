import { Link } from "@tanstack/react-router";
import { BadgeCheck, Building2, CalendarPlus, CircleAlert, GraduationCap, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AVAILABILITY_LABEL, MODE_LABEL, availabilityState, type AvailabilityState, type Doctor } from "@/lib/directory";
import { cn } from "@/lib/utils";

export function DoctorAvatar({ doctor, className }: { doctor: Doctor; className?: string }) {
  const initials = doctor.full_name
    .replace(/^Dr\.?\s*/i, "")
    .split(" ")
    .map((p) => p[0] ?? "")
    .slice(0, 2)
    .join("");
  return doctor.photo_url ? (
    <img
      src={doctor.photo_url}
      alt={`Portrait of ${doctor.full_name}`}
      loading="lazy"
      width={160}
      height={160}
      className={cn("size-20 shrink-0 rounded-2xl object-cover", className)}
    />
  ) : (
    <span
      role="img"
      aria-label={`${doctor.full_name} (no photo)`}
      className={cn(
        "flex size-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-primary font-display text-2xl font-semibold text-primary-foreground",
        className,
      )}
    >
      {initials}
    </span>
  );
}

const STATE_STYLE: Record<AvailabilityState, string> = {
  available: "bg-success-soft text-success",
  demo: "bg-warning-soft text-warning-foreground",
  not_verified: "bg-muted text-muted-foreground",
  unavailable: "bg-muted text-muted-foreground",
};

export function AvailabilityBadge({ doctor }: { doctor: Doctor }) {
  const s = availabilityState(doctor);
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium", STATE_STYLE[s])}>
      {AVAILABILITY_LABEL[s]}
    </span>
  );
}

export function VerifiedBadge({ doctor }: { doctor: Doctor }) {
  const ok = doctor.verification_status === "approved";
  return (
    <span className={cn("inline-flex items-center gap-1 text-xs font-medium", ok ? "text-success" : "text-muted-foreground")}>
      {ok ? <BadgeCheck className="size-4" aria-hidden="true" /> : <CircleAlert className="size-4" aria-hidden="true" />}
      {ok ? (doctor.is_demo ? "Credentials approved (demo record)" : "Verified credentials") : "Credentials not verified"}
    </span>
  );
}

export function DoctorCard({ doctor: d }: { doctor: Doctor }) {
  return (
    <article className="tilt-card flex h-full flex-col rounded-3xl border bg-card p-5 shadow-soft">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-4">
        <DoctorAvatar doctor={d} />
        <div className="min-w-0">
          <h3 className="truncate text-lg font-semibold">
            <Link to="/doctors/$id" params={{ id: d.id }} className="hover:text-primary">
              {d.full_name}
            </Link>
          </h3>
          <p className="text-sm font-medium text-secondary">{d.specialty}</p>
          <div className="mt-1.5">
            <VerifiedBadge doctor={d} />
          </div>
        </div>
      </div>
      <dl className="mt-4 flex-1 space-y-2 text-sm">
        <div className="flex items-start gap-2">
          <GraduationCap className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <dd>
            <span className="sr-only">Qualifications: </span>
            {d.qualifications} · {d.experience_years} yrs experience
          </dd>
        </div>
        <div className="flex items-start gap-2">
          <Building2 className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <dd>
            <span className="sr-only">Hospital: </span>
            {d.hospital_name ?? "No hospital affiliation listed"}
            {d.city ? `, ${d.city}` : ""}
          </dd>
        </div>
        <div className="flex items-start gap-2">
          <Video className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <dd>
            <span className="sr-only">Consultation types: </span>
            {d.consultation_modes.map((m) => MODE_LABEL[m]).join(" · ")}
          </dd>
        </div>
      </dl>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <AvailabilityBadge doctor={d} />
        {d.consultation_fee != null && <span className="text-sm font-semibold">৳{d.consultation_fee.toLocaleString("en-BD")}</span>}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button asChild variant="outline" className="h-11">
          <Link to="/doctors/$id" params={{ id: d.id }}>View profile</Link>
        </Button>
        <Button asChild className="h-11">
          <Link to="/book" search={{ doctor: d.id }}>
            <CalendarPlus aria-hidden="true" /> Book
          </Link>
        </Button>
      </div>
    </article>
  );
}
