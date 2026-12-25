import { errorMessage } from "@/lib/utils";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, type ErrorComponentProps } from "@tanstack/react-router";
import { LocateFixed, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { z } from "zod";
import { HospitalCard } from "@/components/hospitals/HospitalCard";
import { HospitalMap } from "@/components/hospitals/HospitalMap";
import { PageBody, PageHeader } from "@/components/site/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useOrigin } from "@/hooks/use-origin";
import { CITY_CENTRES } from "@/lib/config";
import { hospitalsQuery } from "@/lib/directory";
import { haversineKm } from "@/lib/slots";

const TITLE = "Find Nearby Hospitals — Medinexa AI";
const DESC = "Discover government and private hospitals near you on a map, with distance, contact numbers, departments and directions.";

const searchSchema = z.object({
  q: z.string().optional(),
  type: z.string().optional(),
  dept: z.string().optional(),
  city: z.string().optional(),
  within: z.number().optional(),
});

export const Route = createFileRoute("/hospitals")({
  validateSearch: searchSchema,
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
  component: HospitalsPage,
  errorComponent: ({ error }: ErrorComponentProps) => (
    <PageHeader title="Hospitals couldn't be loaded" description={errorMessage(error)} />
  ),
  notFoundComponent: () => <PageHeader title="Not found" />,
});

const ANY = "any";

function HospitalsPage() {
  const { data: hospitals } = useSuspenseQuery(hospitalsQuery);
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { origin, locate, locating } = useOrigin(search.city);
  const [selected, setSelected] = useState<string | null>(null);

  const set = (patch: Partial<z.infer<typeof searchSchema>>) =>
    void navigate({
      to: ".",
      search: (prev) => {
        const next = { ...prev, ...patch };
        for (const k of Object.keys(next) as Array<keyof typeof next>) {
          if (next[k] === undefined || next[k] === "") delete next[k];
        }
        return next;
      },
      replace: true,
    });

  const departments = useMemo(
    () => [...new Set(hospitals.flatMap((h) => h.departments))].sort(),
    [hospitals],
  );

  const results = useMemo(() => {
    const q = (search.q ?? "").trim().toLowerCase();
    return hospitals
      .map((h) => ({ h, km: haversineKm(origin, { lat: h.latitude, lng: h.longitude }) }))
      .filter(({ h, km }) => {
        if (q && !`${h.name} ${h.address} ${h.city}`.toLowerCase().includes(q)) return false;
        if (search.type && h.facility_type !== search.type) return false;
        if (search.dept && !h.departments.includes(search.dept)) return false;
        if (search.within && km > search.within) return false;
        return true;
      })
      .sort((a, b) => a.km - b.km);
  }, [hospitals, origin, search.q, search.type, search.dept, search.within]);

  const mapHospitals = useMemo(() => results.map((r) => r.h), [results]);

  return (
    <>
      <PageHeader
        eyebrow="Hospital discovery"
        title="Find hospitals near you"
        description="Use your location or pick a city, then filter by type, department and distance."
      />
      <PageBody>
        <div className="glass rounded-3xl p-4 sm:p-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1fr_auto] lg:items-end">
            <div className="col-span-2 lg:col-span-1">
              <Label htmlFor="h-q">Search</Label>
              <div className="relative mt-1.5">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <Input
                  id="h-q"
                  className="h-11 rounded-full pl-9"
                  placeholder="Hospital name or area"
                  value={search.q ?? ""}
                  onChange={(e) => set({ q: e.target.value })}
                />
              </div>
            </div>
            <Filter label="City" value={search.city} onChange={(v) => set({ city: v })} options={Object.keys(CITY_CENTRES)} anyLabel="Near me / default" />
            <Filter label="Type" value={search.type} onChange={(v) => set({ type: v })} options={["government", "private"]} anyLabel="All types" />
            <Filter label="Department" value={search.dept} onChange={(v) => set({ dept: v })} options={departments} anyLabel="All departments" />
            <Filter
              label="Distance"
              value={search.within ? String(search.within) : undefined}
              onChange={(v) => set({ within: v ? Number(v) : undefined })}
              options={["5", "10", "25", "100"]}
              format={(v) => `Within ${v} km`}
              anyLabel="Any distance"
            />
            <Button variant="hero" className="col-span-2 h-11 lg:col-span-1" onClick={() => { set({ city: undefined }); locate(); }} disabled={locating}>
              <LocateFixed aria-hidden="true" /> {locating ? "Locating…" : "Use my location"}
            </Button>
          </div>
          <p className="mt-3 text-xs text-muted-foreground" aria-live="polite">
            Measuring distance from <strong className="text-foreground">{origin.label}</strong>
            {origin.source === "default" && " — share your location or pick a city for accurate distances"}. Straight-line distance, not travel time.
          </p>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <div className="h-[300px] overflow-hidden rounded-3xl border shadow-soft sm:h-[380px] lg:sticky lg:top-24 lg:order-2 lg:h-[calc(100vh-8rem)]">
            <HospitalMap hospitals={mapHospitals} origin={origin} selectedId={selected} onSelect={setSelected} className="size-full" />
          </div>
          <div className="lg:order-1">
            <p className="mb-3 text-sm text-muted-foreground" aria-live="polite">
              {results.length} {results.length === 1 ? "hospital" : "hospitals"} found
            </p>
            {results.length === 0 ? (
              <div className="rounded-3xl border border-dashed p-8 text-center">
                <p className="font-medium">No hospitals match these filters</p>
                <p className="mt-1 text-sm text-muted-foreground">Try a wider distance or clear a filter.</p>
                <Button variant="outline" className="mt-4" onClick={() => void navigate({ to: ".", search: {}, replace: true })}>
                  Clear filters
                </Button>
              </div>
            ) : (
              <ul className="space-y-4">
                {results.map(({ h, km }) => (
                  <li key={h.id}>
                    <HospitalCard hospital={h} distanceKm={km} selected={selected === h.id} onSelect={() => setSelected(h.id)} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </PageBody>
    </>
  );
}

function Filter({
  label,
  value,
  onChange,
  options,
  anyLabel,
  format,
}: {
  label: string;
  value: string | undefined;
  onChange: (v: string | undefined) => void;
  options: string[];
  anyLabel: string;
  format?: (v: string) => string;
}) {
  return (
    <div className="min-w-0">
      <Label>{label}</Label>
      <Select value={value ?? ANY} onValueChange={(v) => onChange(v === ANY ? undefined : v)}>
        <SelectTrigger className="mt-1.5 h-11 w-full rounded-full capitalize" aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ANY}>{anyLabel}</SelectItem>
          {options.map((o) => (
            <SelectItem key={o} value={o} className="capitalize">
              {format ? format(o) : o}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
