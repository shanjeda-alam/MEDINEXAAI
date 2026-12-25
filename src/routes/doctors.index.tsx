import { errorMessage } from "@/lib/utils";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, type ErrorComponentProps } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useMemo } from "react";
import { z } from "zod";
import { DoctorCard } from "@/components/doctors/DoctorCard";
import { DemoBadge } from "@/components/site/Disclaimer";
import { PageBody, PageHeader } from "@/components/site/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { doctorsQuery, specialtiesQuery } from "@/lib/directory";
import { slotsForDate } from "@/lib/slots";

const TITLE = "Find Doctors by Specialty — Medinexa AI";
const DESC = "Search doctors by specialty, hospital, location, consultation type and appointment date, then request an appointment.";

const searchSchema = z.object({
  q: z.string().optional(),
  specialty: z.string().optional(),
  hospital: z.string().optional(),
  city: z.string().optional(),
  mode: z.string().optional(),
  date: z.string().optional(),
});

export const Route = createFileRoute("/doctors/")({
  validateSearch: searchSchema,
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(doctorsQuery),
      context.queryClient.ensureQueryData(specialtiesQuery),
    ]),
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
  component: DoctorsPage,
  errorComponent: ({ error }: ErrorComponentProps) => <PageHeader title="Doctors couldn't be loaded" description={errorMessage(error)} />,
  notFoundComponent: () => <PageHeader title="Not found" />,
});

const ANY = "any";

function DoctorsPage() {
  const { data: doctors } = useSuspenseQuery(doctorsQuery);
  const { data: specialties } = useSuspenseQuery(specialtiesQuery);
  const search = Route.useSearch();
  const navigate = Route.useNavigate();

  const set = (patch: Partial<z.infer<typeof searchSchema>>) =>
    void navigate({
      to: ".",
      search: (prev) => {
        const next = { ...prev, ...patch };
        for (const k of Object.keys(next) as Array<keyof typeof next>) {
          if (!next[k]) delete next[k];
        }
        return next;
      },
      replace: true,
    });

  const hospitals = useMemo(() => [...new Set(doctors.flatMap((d) => (d.hospital_name ? [d.hospital_name] : [])))].sort(), [doctors]);
  const cities = useMemo(() => [...new Set(doctors.flatMap((d) => (d.city ? [d.city] : [])))].sort(), [doctors]);

  const results = useMemo(() => {
    const q = (search.q ?? "").trim().toLowerCase();
    return doctors.filter((d) => {
      if (q && !`${d.full_name} ${d.specialty} ${d.hospital_name ?? ""}`.toLowerCase().includes(q)) return false;
      if (search.specialty && d.specialty !== search.specialty) return false;
      if (search.hospital && d.hospital_name !== search.hospital) return false;
      if (search.city && d.city !== search.city) return false;
      if (search.mode && !d.consultation_modes.some((m) => m === search.mode)) return false;
      if (search.date && slotsForDate(d.availability, search.date).length === 0) return false;
      return true;
    });
  }, [doctors, search]);

  const hasFilters = Object.values(search).some(Boolean);

  return (
    <>
      <PageHeader
        eyebrow="Doctor matching"
        title="Find the right doctor"
        description="Filter by specialty, hospital, location and how you want to be seen."
      />
      <PageBody>
        <div className="glass rounded-3xl p-4 sm:p-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6 xl:items-end">
            <div className="col-span-2 lg:col-span-1">
              <Label htmlFor="d-q">Search</Label>
              <div className="relative mt-1.5">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <Input id="d-q" className="h-11 rounded-full pl-9" placeholder="Doctor or specialty" value={search.q ?? ""} onChange={(e) => set({ q: e.target.value })} />
              </div>
            </div>
            <Pick label="Specialty" value={search.specialty} onChange={(v) => set({ specialty: v })} options={specialties.map((s) => ({ value: s.name, label: s.name }))} anyLabel="All specialties" />
            <Pick label="Hospital" value={search.hospital} onChange={(v) => set({ hospital: v })} options={hospitals.map((h) => ({ value: h, label: h }))} anyLabel="All hospitals" />
            <Pick label="Location" value={search.city} onChange={(v) => set({ city: v })} options={cities.map((c) => ({ value: c, label: c }))} anyLabel="All locations" />
            <Pick
              label="Consultation type"
              value={search.mode}
              onChange={(v) => set({ mode: v })}
              options={[{ value: "in_person", label: "In person" }, { value: "telehealth", label: "Telehealth" }]}
              anyLabel="Any type"
            />
            <div>
              <Label htmlFor="d-date">Appointment date</Label>
              <Input
                id="d-date"
                type="date"
                className="mt-1.5 h-11 rounded-full"
                min={new Date().toISOString().slice(0, 10)}
                value={search.date ?? ""}
                onChange={(e) => set({ date: e.target.value })}
              />
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {results.length} {results.length === 1 ? "doctor" : "doctors"} found
          </p>
          {doctors.some((d) => d.is_demo) && <DemoBadge>Sample doctors · availability not live</DemoBadge>}
          {hasFilters && (
            <Button variant="link" size="sm" className="h-auto p-0" onClick={() => void navigate({ to: ".", search: {}, replace: true })}>
              Clear filters
            </Button>
          )}
        </div>

        {results.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-dashed p-10 text-center">
            <p className="font-medium">No doctors match these filters</p>
            <p className="mt-1 text-sm text-muted-foreground">Try another specialty or remove the date.</p>
          </div>
        ) : (
          <ul className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {results.map((d) => (
              <li key={d.id}>
                <DoctorCard doctor={d} />
              </li>
            ))}
          </ul>
        )}
      </PageBody>
    </>
  );
}

function Pick({
  label,
  value,
  onChange,
  options,
  anyLabel,
}: {
  label: string;
  value: string | undefined;
  onChange: (v: string | undefined) => void;
  options: Array<{ value: string; label: string }>;
  anyLabel: string;
}) {
  return (
    <div className="min-w-0">
      <Label>{label}</Label>
      <Select value={value ?? ANY} onValueChange={(v) => onChange(v === ANY ? undefined : v)}>
        <SelectTrigger className="mt-1.5 h-11 w-full rounded-full" aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ANY}>{anyLabel}</SelectItem>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
