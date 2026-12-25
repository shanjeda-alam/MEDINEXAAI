import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Building2, CalendarCheck, Check, Video } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { DoctorAvatar } from "@/components/doctors/DoctorCard";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { DemoBadge } from "@/components/site/Disclaimer";
import { PageBody, PageHeader } from "@/components/site/PageHeader";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { MODE_LABEL, doctorsQuery, specialtiesQuery } from "@/lib/directory";
import { addDays, fmtDateTime, fmtTime, todayInDhaka } from "@/lib/format";
import { openSlots, slotToIso, slotsForDate } from "@/lib/slots";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/book")({
  validateSearch: z.object({ doctor: z.string().optional(), specialty: z.string().optional() }),
  head: () => ({ meta: [{ title: "Book an appointment — Medinexa AI" }, { name: "robots", content: "noindex" }] }),
  component: BookPage,
});

const STEPS = ["Specialty", "Doctor", "Where", "Date", "Time", "Reason", "Review"] as const;

function BookPage() {
  const search = Route.useSearch();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data: doctors = [], isLoading } = useQuery(doctorsQuery);
  const { data: specialties = [] } = useQuery(specialtiesQuery);

  const preset = doctors.find((d) => d.id === search.doctor);
  const [specialty, setSpecialty] = useState<string | null>(search.specialty ?? null);
  const [doctorId, setDoctorId] = useState<string | null>(search.doctor ?? null);
  const [mode, setMode] = useState<"in_person" | "telehealth" | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [step, setStep] = useState(search.doctor ? 2 : search.specialty ? 1 : 0);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ starts_at: string; status: string } | null>(null);

  const doctor = doctors.find((d) => d.id === doctorId) ?? null;
  const activeSpecialty = specialty ?? preset?.specialty ?? null;
  const withDoctors = useMemo(() => new Set(doctors.map((d) => d.specialty)), [doctors]);
  const today = todayInDhaka();
  const days = useMemo(() => Array.from({ length: 21 }, (_, i) => addDays(today, i)), [today]);

  const { data: taken = [], isFetching: loadingSlots } = useQuery({
    queryKey: ["taken", doctorId, date],
    enabled: Boolean(doctorId && date),
    queryFn: async () => {
      const from = slotToIso(date ?? today, "00:00");
      const to = slotToIso(addDays(date ?? today, 1), "00:00");
      const { data, error } = await supabase.rpc("taken_slots", { _doctor_id: doctorId ?? "", _from: from, _to: to });
      if (error) throw error;
      return data;
    },
  });
  const slots = doctor && date ? openSlots(doctor.availability, date, taken) : [];

  const canNext = [Boolean(activeSpecialty), Boolean(doctor), Boolean(mode), Boolean(date), Boolean(time), reason.trim().length >= 3, true][step] ?? false;

  async function submit() {
    if (!user || !doctor || !mode || !date || !time) return;
    setBusy(true);
    const starts_at = slotToIso(date, time);
    const { data, error } = await supabase
      .from("appointments")
      .insert({ patient_id: user.id, doctor_id: doctor.id, starts_at, ends_at: starts_at, consultation_type: mode, reason: reason.trim() })
      .select("starts_at,status")
      .single();
    setBusy(false);
    if (error) {
      if (error.code === "23505") {
        toast.error("That time was just taken. Please pick another slot.");
        setTime(null);
        setStep(4);
        void queryClient.invalidateQueries({ queryKey: ["taken", doctorId, date] });
      } else {
        toast.error(error.message || "The appointment could not be requested.");
      }
      return;
    }
    void queryClient.invalidateQueries({ queryKey: ["appointments"] });
    setDone(data);
  }

  if (done && doctor) {
    return (
      <>
        <PageHeader eyebrow="Appointment" title="Request sent" description="The doctor will confirm or decline. You'll see the status in your dashboard and notifications." />
        <PageBody className="max-w-2xl">
          <div className="rounded-3xl border bg-card p-6 shadow-soft" role="status">
            <div className="flex items-center gap-3">
              <span className="flex size-12 items-center justify-center rounded-full bg-success-soft text-success"><CalendarCheck aria-hidden="true" /></span>
              <div className="min-w-0">
                <p className="font-semibold">{doctor.full_name}</p>
                <p className="text-sm text-muted-foreground">{fmtDateTime(done.starts_at)} · {mode ? MODE_LABEL[mode] : ""}</p>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2 text-sm">Status: <StatusBadge status={done.status} /></div>
            {doctor.is_demo && <p className="mt-3 text-sm text-muted-foreground">This is a sample doctor, so nobody will respond to this request. It shows how booking works.</p>}
            <div className="mt-6 flex flex-col gap-2 sm:flex-row">
              <Button asChild className="h-11"><Link to="/dashboard">Go to my dashboard</Link></Button>
              <Button asChild variant="outline" className="h-11"><Link to="/doctors">Find another doctor</Link></Button>
            </div>
          </div>
        </PageBody>
      </>
    );
  }

  return (
    <>
      <PageHeader eyebrow="Appointment booking" title="Request an appointment" description="Seven short steps. Your request is sent to the doctor, who confirms or declines it." />
      <PageBody className="max-w-4xl">
        <ol className="mb-6 flex gap-1.5 overflow-x-auto pb-1" aria-label="Booking steps">
          {STEPS.map((s, i) => (
            <li key={s} className="shrink-0">
              <button
                type="button"
                disabled={i > step}
                onClick={() => setStep(i)}
                aria-current={i === step ? "step" : undefined}
                className={cn(
                  "flex items-center gap-2 rounded-full border px-3 py-2 text-sm font-medium transition-colors",
                  i === step ? "border-primary bg-primary text-primary-foreground" : i < step ? "border-success/40 bg-success-soft text-success" : "text-muted-foreground",
                )}
              >
                {i < step ? <Check className="size-4" aria-hidden="true" /> : <span>{i + 1}</span>} {s}
              </button>
            </li>
          ))}
        </ol>

        <div className="rounded-3xl border bg-card p-5 shadow-soft sm:p-7">
          {isLoading && <p className="text-muted-foreground">Loading doctors…</p>}

          {step === 0 && (
            <fieldset>
              <legend className="text-xl font-semibold">Which specialty do you need?</legend>
              <p className="mt-1 text-sm text-muted-foreground">Not sure? <Link to="/assistant" className="font-semibold text-primary underline underline-offset-2">Ask the AI assistant</Link> for a suggestion.</p>
              <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {specialties.map((s) => {
                  const has = withDoctors.has(s.name);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      disabled={!has}
                      aria-pressed={activeSpecialty === s.name}
                      onClick={() => { setSpecialty(s.name); setDoctorId(null); setMode(null); setDate(null); setTime(null); setStep(1); }}
                      className={cn("rounded-2xl border p-4 text-left transition-colors disabled:opacity-50", activeSpecialty === s.name ? "border-primary bg-accent" : "hover:bg-muted")}
                    >
                      <span className="font-medium">{s.name}</span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">{has ? s.description : "No doctors listed yet"}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}

          {step === 1 && (
            <fieldset>
              <legend className="text-xl font-semibold">Choose a {activeSpecialty} doctor</legend>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {doctors.filter((d) => d.specialty === activeSpecialty).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    aria-pressed={doctorId === d.id}
                    onClick={() => { setDoctorId(d.id); setMode(null); setDate(null); setTime(null); setStep(2); }}
                    className={cn("grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-2xl border p-3 text-left", doctorId === d.id ? "border-primary bg-accent" : "hover:bg-muted")}
                  >
                    <DoctorAvatar doctor={d} className="size-14 text-lg" />
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{d.full_name}</span>
                      <span className="block truncate text-sm text-muted-foreground">{d.hospital_name ?? "No hospital listed"}</span>
                      <span className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                        {d.consultation_fee != null && <span className="font-semibold">৳{d.consultation_fee}</span>}
                        {d.is_demo && <DemoBadge>Sample doctor</DemoBadge>}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          {step === 2 && doctor && (
            <fieldset>
              <legend className="text-xl font-semibold">How would you like to see {doctor.full_name}?</legend>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {doctor.consultation_modes.map((m) => (
                  <button key={m} type="button" aria-pressed={mode === m} onClick={() => { setMode(m); setStep(3); }} className={cn("rounded-2xl border p-5 text-left", mode === m ? "border-primary bg-accent" : "hover:bg-muted")}>
                    {m === "in_person" ? <Building2 className="size-6 text-secondary" aria-hidden="true" /> : <Video className="size-6 text-secondary" aria-hidden="true" />}
                    <span className="mt-3 block font-semibold">{m === "in_person" ? "At the hospital" : "Telehealth"}</span>
                    <span className="mt-1 block text-sm text-muted-foreground">
                      {m === "in_person" ? (doctor.hospital_name ?? "Hospital not listed") : "A remote consultation. Live video calling is not built in yet; the doctor will contact you about how to connect."}
                    </span>
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          {step === 3 && doctor && (
            <fieldset>
              <legend className="text-xl font-semibold">Pick a date</legend>
              <p className="mt-1 text-sm text-muted-foreground">Dates the doctor has consultation hours in the next three weeks (Bangladesh time).</p>
              <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7">
                {days.map((d) => {
                  const has = slotsForDate(doctor.availability, d).length > 0;
                  const dt = new Date(`${d}T12:00:00Z`);
                  return (
                    <button
                      key={d}
                      type="button"
                      disabled={!has}
                      aria-pressed={date === d}
                      aria-label={dt.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })}
                      onClick={() => { setDate(d); setTime(null); setStep(4); }}
                      className={cn("rounded-2xl border px-2 py-3 text-center disabled:opacity-40", date === d ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted")}
                    >
                      <span className="block text-xs">{dt.toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" })}</span>
                      <span className="block font-display text-lg font-semibold">{dt.getUTCDate()}</span>
                      <span className="block text-xs">{dt.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" })}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}

          {step === 4 && doctor && date && (
            <fieldset>
              <legend className="text-xl font-semibold">Pick a time</legend>
              <p className="mt-1 text-sm text-muted-foreground">30-minute slots. Times already requested by someone else are hidden.</p>
              {loadingSlots ? (
                <p className="mt-5 text-muted-foreground">Checking open times…</p>
              ) : slots.length === 0 ? (
                <p className="mt-5 rounded-2xl border border-dashed p-6 text-center text-muted-foreground">No open times on this date. Go back and choose another day.</p>
              ) : (
                <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
                  {slots.map((s) => (
                    <button key={s} type="button" aria-pressed={time === s} onClick={() => { setTime(s); setStep(5); }} className={cn("h-11 rounded-full border text-sm font-medium", time === s ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted")}>
                      {fmtTime(s)}
                    </button>
                  ))}
                </div>
              )}
            </fieldset>
          )}

          {step === 5 && (
            <div>
              <Label htmlFor="reason" className="text-xl font-semibold">What is the appointment for?</Label>
              <p className="mt-1 text-sm text-muted-foreground">The doctor will see this with your request.</p>
              <Textarea id="reason" className="mt-4 min-h-32 rounded-2xl text-base" maxLength={1000} placeholder="e.g. Ankle pain and swelling for three days after a fall" value={reason} onChange={(e) => setReason(e.target.value)} />
            </div>
          )}

          {step === 6 && doctor && mode && date && time && (
            <div>
              <h2 className="text-xl font-semibold">Review your request</h2>
              <dl className="mt-5 divide-y text-sm">
                {[
                  ["Specialty", doctor.specialty],
                  ["Doctor", doctor.full_name],
                  ["Where", mode === "in_person" ? (doctor.hospital_name ?? "Hospital") : "Telehealth"],
                  ["When", `${fmtDateTime(slotToIso(date, time))} (Bangladesh time)`],
                  ["Fee", doctor.consultation_fee != null ? `৳${doctor.consultation_fee} (paid to the doctor, not through this app)` : "Not listed"],
                  ["Reason", reason.trim()],
                ].map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[6rem_minmax(0,1fr)] gap-3 py-3">
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="font-medium">{v}</dd>
                  </div>
                ))}
              </dl>
              {doctor.is_demo && <p className="mt-3 rounded-2xl bg-warning-soft p-3 text-sm text-warning-foreground">This is a sample doctor. Your request is saved, but nobody will respond to it.</p>}
            </div>
          )}

          <div className="mt-8 flex items-center justify-between gap-3">
            <Button variant="outline" className="h-11" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
              <ArrowLeft aria-hidden="true" /> Back
            </Button>
            {step < 6 ? (
              <Button className="h-11" onClick={() => setStep((s) => s + 1)} disabled={!canNext}>
                Continue <ArrowRight aria-hidden="true" />
              </Button>
            ) : (
              <Button variant="hero" className="h-11" onClick={() => void submit()} disabled={busy}>
                {busy ? "Sending…" : "Submit appointment request"}
              </Button>
            )}
          </div>
        </div>
      </PageBody>
    </>
  );
}
