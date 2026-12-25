import { errorMessage } from "@/lib/utils";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound, type ErrorComponentProps } from "@tanstack/react-router";
import { ArrowLeft, CalendarPlus, Languages } from "lucide-react";
import { AvailabilityBadge, DoctorAvatar, VerifiedBadge } from "@/components/doctors/DoctorCard";
import { DemoBadge } from "@/components/site/Disclaimer";
import { PageBody, PageHeader } from "@/components/site/PageHeader";
import { Button } from "@/components/ui/button";
import { MODE_LABEL, doctorsQuery } from "@/lib/directory";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export const Route = createFileRoute("/doctors/$id")({
  loader: async ({ context, params }) => {
    const doctors = await context.queryClient.ensureQueryData(doctorsQuery);
    const doctor = doctors.find((d) => d.id === params.id);
    if (!doctor) throw notFound();
    return { name: doctor.full_name, specialty: doctor.specialty };
  },
  head: ({ loaderData }) => {
    const title = loaderData ? `${loaderData.name}, ${loaderData.specialty} — Medinexa AI` : "Doctor — Medinexa AI";
    const description = loaderData
      ? `Profile, qualifications, hospital and consultation hours for ${loaderData.name}. Request an appointment online.`
      : "Doctor profile";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "profile" },
        { name: "twitter:card", content: "summary" },
        ...(loaderData ? [] : [{ name: "robots", content: "noindex" }]),
      ],
    };
  },
  component: DoctorPage,
  errorComponent: ({ error }: ErrorComponentProps) => <PageHeader title="This profile couldn't be loaded" description={errorMessage(error)} />,
  notFoundComponent: () => (
    <PageHeader title="Doctor not found" description="This profile does not exist or is no longer listed.">
      <Button asChild><Link to="/doctors">Browse doctors</Link></Button>
    </PageHeader>
  ),
});

function DoctorPage() {
  const { id } = Route.useParams();
  const { data: doctors } = useSuspenseQuery(doctorsQuery);
  const d = doctors.find((x) => x.id === id);
  if (!d) return null;

  return (
    <>
      <div className="bg-gradient-hero pb-8 pt-24 sm:pt-28">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <Link to="/doctors" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary">
            <ArrowLeft className="size-4" aria-hidden="true" /> All doctors
          </Link>
          <div className="mt-5 grid gap-5 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center">
            <DoctorAvatar doctor={d} className="size-28 rounded-3xl text-4xl shadow-elevated sm:size-36" />
            <div className="min-w-0">
              <h1 className="text-3xl font-semibold sm:text-4xl">{d.full_name}</h1>
              <p className="mt-1 text-lg font-medium text-secondary">{d.specialty}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <VerifiedBadge doctor={d} />
                <AvailabilityBadge doctor={d} />
                {d.is_demo && <DemoBadge>Sample profile</DemoBadge>}
              </div>
            </div>
          </div>
        </div>
      </div>
      <PageBody className="max-w-5xl">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <div className="space-y-6">
            <section className="rounded-3xl border bg-card p-6 shadow-soft">
              <h2 className="text-lg font-semibold">About</h2>
              <p className="mt-2 text-muted-foreground">{d.bio}</p>
              <dl className="mt-5 grid gap-4 sm:grid-cols-2">
                <Item label="Qualifications" value={d.qualifications} />
                <Item label="Experience" value={`${d.experience_years} years`} />
                <Item label="Hospital" value={d.hospital_name ? `${d.hospital_name}${d.city ? `, ${d.city}` : ""}` : "Not listed"} />
                <Item label="Consultation types" value={d.consultation_modes.map((m) => MODE_LABEL[m]).join(", ")} />
              </dl>
              <p className="mt-5 flex items-center gap-2 text-sm">
                <Languages className="size-4 text-muted-foreground" aria-hidden="true" /> Speaks {d.languages.join(", ")}
              </p>
            </section>
            <section className="rounded-3xl border bg-card p-6 shadow-soft">
              <h2 className="text-lg font-semibold">Consultation hours</h2>
              {d.availability.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">This doctor has not published consultation hours.</p>
              ) : (
                <ul className="mt-3 divide-y text-sm">
                  {[...d.availability]
                    .sort((a, b) => a.day_of_week - b.day_of_week)
                    .map((w) => (
                      <li key={`${w.day_of_week}-${w.start_time}`} className="flex justify-between py-2.5">
                        <span className="font-medium">{DAYS[w.day_of_week]}</span>
                        <span className="text-muted-foreground">{w.start_time} – {w.end_time}</span>
                      </li>
                    ))}
                </ul>
              )}
              {d.is_demo && (
                <p className="mt-3 text-xs text-muted-foreground">Sample hours. Live availability is only shown when a doctor's real schedule is connected.</p>
              )}
            </section>
          </div>
          <aside className="h-fit rounded-3xl bg-gradient-deep p-6 text-primary-foreground shadow-elevated lg:sticky lg:top-24">
            <p className="text-sm text-primary-foreground/75">Consultation fee</p>
            <p className="mt-1 font-display text-3xl font-semibold">
              {d.consultation_fee != null ? `৳${d.consultation_fee.toLocaleString("en-BD")}` : "Not listed"}
            </p>
            <Button asChild size="xl" variant="secondary" className="mt-5 w-full bg-card text-primary hover:bg-card/90">
              <Link to="/book" search={{ doctor: d.id }}>
                <CalendarPlus aria-hidden="true" /> Request appointment
              </Link>
            </Button>
            <p className="mt-3 text-xs text-primary-foreground/70">You choose a date and time next. The doctor confirms or declines your request.</p>
          </aside>
        </div>
      </PageBody>
    </>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</dt>
      <dd className="mt-1 font-medium">{value}</dd>
    </div>
  );
}
