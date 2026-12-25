import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BadgeCheck, Bell, CalendarClock, CalendarDays, Clock, Inbox, LayoutDashboard, UserRound, Video } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { NotificationsPanel, useNotifications } from "@/components/dashboard/Notifications";
import { DashboardShell, Empty, ErrorNote, Loading, Panel, Stat, type TabDef } from "@/components/dashboard/Shell";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { PageBody, PageHeader } from "@/components/site/PageHeader";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import { isStaffEmail, STAFF_EMAIL_DOMAIN } from "@/lib/accounts";
import { supabase } from "@/integrations/supabase/client";
import { fmtDateTime, todayInDhaka } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/dashboard/doctor")({
  validateSearch: z.object({ tab: z.string().optional() }),
  head: () => ({ meta: [{ title: "Doctor workspace — Medinexa AI" }, { name: "robots", content: "noindex" }] }),
  component: DoctorDashboard,
});

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const TIMES = Array.from({ length: 33 }, (_, i) => `${String(6 + Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);

type ProfileForm = {
  full_name: string;
  specialty_id: string;
  hospital_id: string;
  qualifications: string;
  experience_years: string;
  bio: string;
  consultation_fee: string;
  in_person: boolean;
  telehealth: boolean;
};

function useDoctorProfile(userId: string | undefined) {
  return useQuery({
    queryKey: ["doctor-profile", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("doctor_profiles")
        .select("id,full_name,specialty_id,hospital_id,qualifications,experience_years,bio,consultation_fee,consultation_modes,verification_status,doctor_verification_notes(notes)")
        .eq("user_id", userId ?? "")
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

function useLookups() {
  return useQuery({
    queryKey: ["lookups"],
    queryFn: async () => {
      const [s, h] = await Promise.all([
        supabase.from("specialties").select("id,name").order("name"),
        supabase.from("hospitals").select("id,name,city").order("name"),
      ]);
      if (s.error) throw s.error;
      if (h.error) throw h.error;
      return { specialties: s.data, hospitals: h.data };
    },
  });
}

function DoctorDashboard() {
  const { user, isAdmin } = useAuth();
  const { tab = "overview" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const profile = useDoctorProfile(user?.id);
  const notifications = useNotifications();

  if (profile.isLoading) return <><PageHeader title="Doctor workspace" /><PageBody><Loading /></PageBody></>;
  if (profile.error) return <><PageHeader title="Doctor workspace" /><PageBody><ErrorNote error={profile.error} /></PageBody></>;

  if (!profile.data && !isAdmin && !isStaffEmail(user?.email)) {
    return (
      <>
        <PageHeader eyebrow="Doctor workspace" title="Doctor accounts use a Medinexa email" description={`Doctors sign up with their username@${STAFF_EMAIL_DOMAIN} address. You are signed in with a personal email, which is a patient account.`} />
        <PageBody className="max-w-3xl">
          <Panel title="How to join as a doctor">
            <p className="text-sm text-muted-foreground">
              Sign out, then create a new account with your <span className="font-medium text-foreground">username@{STAFF_EMAIL_DOMAIN}</span> address and apply from this page. Your patient account keeps working as it is.
            </p>
            <Button asChild variant="hero" className="mt-5 h-11"><Link to="/dashboard">Go to my dashboard</Link></Button>
          </Panel>
        </PageBody>
      </>
    );
  }

  if (!profile.data) {
    return (
      <>
        <PageHeader eyebrow="Doctor workspace" title="Join Medinexa AI as a doctor" description="Submit your professional details. An administrator reviews your credentials before your profile is listed and patients can book you." />
        <PageBody className="max-w-3xl">
          <Panel title="Doctor application"><ProfileEditor doctorId={null} initial={null} /></Panel>
        </PageBody>
      </>
    );
  }

  const d = profile.data;
  const approved = d.verification_status === "approved";
  const unread = (notifications.data ?? []).filter((n) => !n.is_read).length;
  const tabs: TabDef[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "requests", label: "Requests", icon: Inbox },
    { id: "schedule", label: "All appointments", icon: CalendarDays },
    { id: "availability", label: "Availability", icon: Clock },
    { id: "profile", label: "Profile", icon: UserRound },
    { id: "notifications", label: "Notifications", icon: Bell, badge: unread },
  ];

  return (
    <DashboardShell
      eyebrow="Doctor workspace"
      title={d.full_name}
      subtitle="Manage appointment requests, your schedule and your public profile."
      tabs={tabs}
      active={tab}
      onChange={(id) => void navigate({ to: ".", search: id === "overview" ? {} : { tab: id }, replace: true })}
    >
      <VerificationBanner status={d.verification_status} notes={d.doctor_verification_notes?.notes ?? ""} />
      {tab === "overview" && <DoctorOverview doctorId={d.id} approved={approved} />}
      {tab === "requests" && <AppointmentList doctorId={d.id} filter="pending" title="Pending appointment requests" />}
      {tab === "schedule" && <AppointmentList doctorId={d.id} filter="all" title="All appointments" />}
      {tab === "availability" && <Availability doctorId={d.id} />}
      {tab === "profile" && (
        <Panel title="Public profile">
          <ProfileEditor
            doctorId={d.id}
            initial={{
              full_name: d.full_name,
              specialty_id: d.specialty_id ?? "",
              hospital_id: d.hospital_id ?? "",
              qualifications: d.qualifications,
              experience_years: String(d.experience_years),
              bio: d.bio,
              consultation_fee: d.consultation_fee != null ? String(d.consultation_fee) : "",
              in_person: d.consultation_modes.includes("in_person"),
              telehealth: d.consultation_modes.includes("telehealth"),
            }}
          />
        </Panel>
      )}
      {tab === "notifications" && <NotificationsPanel />}
    </DashboardShell>
  );
}

function VerificationBanner({ status, notes }: { status: string; notes: string }) {
  if (status === "approved") {
    return <p className="flex items-center gap-2 rounded-2xl border border-success/30 bg-success-soft px-4 py-3 text-sm font-medium text-success"><BadgeCheck className="size-4" aria-hidden="true" /> Credentials verified. Your profile is listed and patients can request appointments.</p>;
  }
  return (
    <div role="status" className="rounded-2xl border border-warning/40 bg-warning-soft px-4 py-3 text-sm text-warning-foreground">
      <p className="font-semibold">{status === "rejected" ? "Your credentials were not approved" : "Credential verification pending"}</p>
      <p>{status === "rejected" ? "Update your profile and contact the administrator." : "An administrator is reviewing your details. Your profile is hidden from patients until it is approved."}</p>
      {notes && <p className="mt-1">Note from the reviewer: {notes}</p>}
    </div>
  );
}

function useDoctorAppointments(doctorId: string) {
  return useQuery({
    queryKey: ["appointments", "doctor", doctorId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("appointments")
        .select("id,starts_at,consultation_type,status,reason,notes,patient_name")
        .eq("doctor_id", doctorId)
        .order("starts_at", { ascending: true })
        .limit(300);
      if (error) throw error;
      return data;
    },
  });
}

function DoctorOverview({ doctorId, approved }: { doctorId: string; approved: boolean }) {
  const { data = [], isLoading, error } = useDoctorAppointments(doctorId);
  const today = todayInDhaka();
  const now = new Date();
  const todays = data.filter((a) => todayInDhaka(new Date(a.starts_at)) === today && ["requested", "confirmed", "completed"].includes(a.status));
  const pending = data.filter((a) => a.status === "requested" && new Date(a.starts_at) > now);
  const upcoming = data.filter((a) => a.status === "confirmed" && new Date(a.starts_at) > now);
  const tele = upcoming.filter((a) => a.consultation_type === "telehealth");

  return (
    <>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat label="Today's appointments" value={todays.length} icon={CalendarClock} />
        <Stat label="Pending requests" value={pending.length} icon={Inbox} tone={pending.length ? "warn" : undefined} />
        <Stat label="Upcoming confirmed" value={upcoming.length} icon={CalendarDays} />
        <Stat label="Telehealth upcoming" value={tele.length} icon={Video} />
      </div>
      {!approved && <p className="text-sm text-muted-foreground">You'll start receiving requests once your credentials are approved.</p>}
      <div className="grid gap-5 xl:grid-cols-2">
        <Panel title="Today">
          {isLoading ? <Loading /> : error ? <ErrorNote error={error} /> : todays.length === 0 ? <Empty title="No appointments today" /> : (
            <ul className="space-y-2">
              {todays.map((a) => (
                <li key={a.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border p-3.5">
                  <div className="min-w-0"><p className="font-medium">{a.patient_name}</p><p className="text-sm text-muted-foreground">{fmtDateTime(a.starts_at)} · {a.consultation_type === "telehealth" ? "Telehealth" : "In person"}</p></div>
                  <StatusBadge status={a.status} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Telehealth consultations">
          {tele.length === 0 ? <Empty title="No telehealth consultations coming up" /> : (
            <ul className="space-y-2">
              {tele.map((a) => (
                <li key={a.id} className="rounded-2xl border p-3.5">
                  <p className="font-medium">{a.patient_name}</p>
                  <p className="text-sm text-muted-foreground">{fmtDateTime(a.starts_at)}</p>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs text-muted-foreground">Live video calling is not built into Medinexa AI. Contact the patient through your usual channel at the booked time.</p>
        </Panel>
      </div>
    </>
  );
}

function AppointmentList({ doctorId, filter, title }: { doctorId: string; filter: "pending" | "all"; title: string }) {
  const queryClient = useQueryClient();
  const { data = [], isLoading, error } = useDoctorAppointments(doctorId);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const rows = filter === "pending" ? data.filter((a) => a.status === "requested" || a.status === "reschedule_requested") : [...data].reverse();

  async function update(id: string, patch: { status?: string; notes?: string }, msg: string) {
    const { error: err } = await supabase.from("appointments").update(patch).eq("id", id);
    if (err) return void toast.error(err.code === "23505" ? "Another active appointment already holds this time." : err.message || "That could not be saved.");
    toast.success(msg);
    void queryClient.invalidateQueries({ queryKey: ["appointments"] });
  }

  return (
    <Panel title={title}>
      {isLoading ? <Loading /> : error ? <ErrorNote error={error} /> : rows.length === 0 ? (
        <Empty title={filter === "pending" ? "No requests waiting" : "No appointments yet"} hint="Patients' requests appear here." />
      ) : (
        <ul className="space-y-3">
          {rows.map((a) => (
            <li key={a.id} className="rounded-2xl border p-4">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                <div className="min-w-0">
                  <p className="font-semibold">{a.patient_name}</p>
                  <p className="text-sm font-medium text-primary">{fmtDateTime(a.starts_at)} · {a.consultation_type === "telehealth" ? "Telehealth" : "In person"}</p>
                  {a.reason && <p className="mt-1 text-sm text-muted-foreground">Reason: {a.reason}</p>}
                </div>
                <StatusBadge status={a.status} />
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {(a.status === "requested" || a.status === "reschedule_requested") && (
                  <>
                    <Button size="sm" className="h-9" onClick={() => void update(a.id, { status: "confirmed" }, "Appointment confirmed")}>Confirm</Button>
                    <Button size="sm" variant="outline" className="h-9" onClick={() => void update(a.id, { status: "reschedule_requested" }, "Reschedule requested")}>Ask to reschedule</Button>
                    <Button size="sm" variant="outline" className="h-9 text-destructive" onClick={() => void update(a.id, { status: "rejected" }, "Request declined")}>Decline</Button>
                  </>
                )}
                {a.status === "confirmed" && (
                  <>
                    <Button size="sm" className="h-9" onClick={() => void update(a.id, { status: "completed" }, "Marked completed")}>Mark completed</Button>
                    <Button size="sm" variant="outline" className="h-9 text-destructive" onClick={() => void update(a.id, { status: "cancelled" }, "Appointment cancelled")}>Cancel</Button>
                  </>
                )}
              </div>
              {filter === "all" && (
                <div className="mt-3">
                  <Label htmlFor={`n-${a.id}`} className="text-xs">Consultation notes (only you and admins can see these)</Label>
                  <div className="mt-1.5 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
                    <Textarea id={`n-${a.id}`} className="min-h-10 rounded-xl" maxLength={2000} value={notes[a.id] ?? a.notes ?? ""} onChange={(e) => setNotes((n) => ({ ...n, [a.id]: e.target.value }))} />
                    <Button variant="outline" className="h-10" onClick={() => void update(a.id, { notes: (notes[a.id] ?? a.notes ?? "").trim() }, "Notes saved")}>Save notes</Button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function Availability({ doctorId }: { doctorId: string }) {
  const queryClient = useQueryClient();
  const { data = [], isLoading } = useQuery({
    queryKey: ["availability", doctorId],
    queryFn: async () => {
      const { data: rows, error } = await supabase.from("doctor_availability").select("day_of_week,start_time,end_time").eq("doctor_id", doctorId);
      if (error) throw error;
      return rows;
    },
  });
  const [week, setWeek] = useState<Array<{ on: boolean; start: string; end: string }>>(DAYS.map(() => ({ on: false, start: "09:00", end: "17:00" })));
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setWeek(DAYS.map((_, i) => {
      const w = data.find((r) => r.day_of_week === i);
      return w ? { on: true, start: w.start_time, end: w.end_time } : { on: false, start: "09:00", end: "17:00" };
    }));
  }, [data]);

  const set = (i: number, patch: Partial<{ on: boolean; start: string; end: string }>) => setWeek((w) => w.map((d, j) => (j === i ? { ...d, ...patch } : d)));

  async function save() {
    const bad = week.findIndex((d) => d.on && d.start >= d.end);
    if (bad >= 0) return void toast.error(`${DAYS[bad]}: the end time must be after the start time.`);
    setBusy(true);
    const del = await supabase.from("doctor_availability").delete().eq("doctor_id", doctorId);
    const rows = week.flatMap((d, i) => (d.on ? [{ doctor_id: doctorId, day_of_week: i, start_time: d.start, end_time: d.end }] : []));
    const ins = rows.length ? await supabase.from("doctor_availability").insert(rows) : { error: null };
    setBusy(false);
    if (del.error || ins.error) return void toast.error("Your hours could not be saved.");
    toast.success("Consultation hours saved");
    void queryClient.invalidateQueries({ queryKey: ["availability", doctorId] });
    void queryClient.invalidateQueries({ queryKey: ["doctors"] });
  }

  return (
    <Panel title="Weekly availability" action={<Button className="h-10" onClick={() => void save()} disabled={busy}>{busy ? "Saving…" : "Save hours"}</Button>}>
      {isLoading ? <Loading /> : (
        <ul className="divide-y">
          {DAYS.map((day, i) => {
            const d = week[i] ?? { on: false, start: "09:00", end: "17:00" };
            return (
              <li key={day} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 sm:grid-cols-[10rem_minmax(0,1fr)]">
                <label className="flex items-center gap-3 font-medium">
                  <Checkbox checked={d.on} onCheckedChange={(v) => set(i, { on: v === true })} aria-label={`Available on ${day}`} /> {day}
                </label>
                {d.on ? (
                  <div className="col-span-2 grid grid-cols-2 gap-2 sm:col-span-1 sm:max-w-xs">
                    <TimeSelect label={`${day} start`} value={d.start} onChange={(v) => set(i, { start: v })} />
                    <TimeSelect label={`${day} end`} value={d.end} onChange={(v) => set(i, { end: v })} />
                  </div>
                ) : <span className="text-sm text-muted-foreground">Not available</span>}
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-3 text-xs text-muted-foreground">Patients can request 30-minute slots inside these hours (Bangladesh time).</p>
    </Panel>
  );
}

function TimeSelect({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="h-10 w-full rounded-xl" aria-label={label}><SelectValue /></SelectTrigger>
      <SelectContent>{TIMES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
    </Select>
  );
}

const EMPTY: ProfileForm = { full_name: "", specialty_id: "", hospital_id: "", qualifications: "", experience_years: "0", bio: "", consultation_fee: "", in_person: true, telehealth: true };

function ProfileEditor({ doctorId, initial }: { doctorId: string | null; initial: ProfileForm | null }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const lookups = useLookups();
  const [form, setForm] = useState<ProfileForm>(initial ?? EMPTY);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof ProfileForm>(k: K, v: ProfileForm[K]) => setForm((f) => ({ ...f, [k]: v }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    const name = form.full_name.trim();
    if (name.length < 3) return void toast.error("Enter your name as patients should see it");
    if (!form.specialty_id) return void toast.error("Choose your specialty");
    if (!form.qualifications.trim()) return void toast.error("Enter your qualifications");
    if (!form.in_person && !form.telehealth) return void toast.error("Choose at least one consultation type");
    const years = Number(form.experience_years);
    const fee = form.consultation_fee === "" ? null : Number(form.consultation_fee);
    if (!Number.isFinite(years) || years < 0 || years > 70) return void toast.error("Enter valid years of experience");
    if (fee !== null && (!Number.isFinite(fee) || fee < 0)) return void toast.error("Enter a valid fee");
    const row = {
      full_name: name.slice(0, 120),
      specialty_id: form.specialty_id,
      hospital_id: form.hospital_id || null,
      qualifications: form.qualifications.trim().slice(0, 300),
      experience_years: Math.round(years),
      bio: form.bio.trim().slice(0, 1500),
      consultation_fee: fee,
      consultation_modes: [...(form.in_person ? ["in_person"] : []), ...(form.telehealth ? ["telehealth"] : [])],
    };
    setBusy(true);
    const { error } = doctorId
      ? await supabase.from("doctor_profiles").update(row).eq("id", doctorId)
      : await supabase.from("doctor_profiles").insert({ ...row, user_id: user.id });
    setBusy(false);
    if (error) return void toast.error(error.code === "23505" ? "You already have a doctor profile." : "Your profile could not be saved.");
    toast.success(doctorId ? "Profile saved" : "Application submitted for review");
    void queryClient.invalidateQueries({ queryKey: ["doctor-profile"] });
    void queryClient.invalidateQueries({ queryKey: ["doctors"] });
  }

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2"><Label htmlFor="d-name">Name shown to patients</Label><Input id="d-name" className="mt-1.5 h-11 rounded-xl" placeholder="Dr. …" value={form.full_name} onChange={(e) => set("full_name", e.target.value)} /></div>
      <div>
        <Label>Specialty</Label>
        <Select value={form.specialty_id} onValueChange={(v) => set("specialty_id", v)}>
          <SelectTrigger className="mt-1.5 h-11 w-full rounded-xl" aria-label="Specialty"><SelectValue placeholder="Choose specialty" /></SelectTrigger>
          <SelectContent>{(lookups.data?.specialties ?? []).map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <div>
        <Label>Hospital affiliation</Label>
        <Select value={form.hospital_id || "none"} onValueChange={(v) => set("hospital_id", v === "none" ? "" : v)}>
          <SelectTrigger className="mt-1.5 h-11 w-full rounded-xl" aria-label="Hospital affiliation"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="none">No hospital listed</SelectItem>
            {(lookups.data?.hospitals ?? []).map((h) => <SelectItem key={h.id} value={h.id}>{h.name}, {h.city}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div><Label htmlFor="d-qual">Qualifications</Label><Input id="d-qual" className="mt-1.5 h-11 rounded-xl" placeholder="MBBS, FCPS (Medicine)" value={form.qualifications} onChange={(e) => set("qualifications", e.target.value)} /></div>
      <div className="grid grid-cols-2 gap-3">
        <div><Label htmlFor="d-exp">Years of experience</Label><Input id="d-exp" type="number" min={0} max={70} className="mt-1.5 h-11 rounded-xl" value={form.experience_years} onChange={(e) => set("experience_years", e.target.value)} /></div>
        <div><Label htmlFor="d-fee">Fee (৳)</Label><Input id="d-fee" type="number" min={0} className="mt-1.5 h-11 rounded-xl" value={form.consultation_fee} onChange={(e) => set("consultation_fee", e.target.value)} /></div>
      </div>
      <div className="sm:col-span-2"><Label htmlFor="d-bio">About you</Label><Textarea id="d-bio" className="mt-1.5 min-h-24 rounded-xl" maxLength={1500} value={form.bio} onChange={(e) => set("bio", e.target.value)} /></div>
      <fieldset className="sm:col-span-2">
        <legend className="text-sm font-medium">Consultation types</legend>
        <div className="mt-2 flex flex-wrap gap-5">
          <label className="flex items-center gap-2"><Checkbox checked={form.in_person} onCheckedChange={(v) => set("in_person", v === true)} /> In person</label>
          <label className="flex items-center gap-2"><Checkbox checked={form.telehealth} onCheckedChange={(v) => set("telehealth", v === true)} /> Telehealth</label>
        </div>
      </fieldset>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <Button type="submit" variant={doctorId ? "default" : "hero"} className="h-11" disabled={busy}>{busy ? "Saving…" : doctorId ? "Save profile" : "Submit for verification"}</Button>
        {!doctorId && <Link to="/dashboard" className="text-sm font-medium text-muted-foreground hover:text-primary">Not a doctor? Back to my dashboard</Link>}
      </div>
    </form>
  );
}
