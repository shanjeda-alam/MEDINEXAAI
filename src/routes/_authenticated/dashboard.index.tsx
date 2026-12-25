import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Bell, Bookmark, CalendarClock, Camera, ClipboardList, LayoutDashboard, MapPin, MessageSquareText, Stethoscope, Trash2, UserRound, Video } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { z } from "zod";
import { ASSESSMENT_COLUMNS, AssessmentView, type Assessment } from "@/components/dashboard/AssessmentView";
import { NotificationsPanel, useNotifications } from "@/components/dashboard/Notifications";
import { DashboardShell, Empty, ErrorNote, Loading, Panel, Stat, type TabDef } from "@/components/dashboard/Shell";
import { StatusBadge, UrgencyBadge } from "@/components/dashboard/StatusBadge";
import { directionsUrl } from "@/components/hospitals/HospitalCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { fmtDate, fmtDateTime } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/dashboard/")({
  validateSearch: z.object({ tab: z.string().optional() }),
  head: () => ({ meta: [{ title: "My dashboard — Medinexa AI" }, { name: "robots", content: "noindex" }] }),
  component: UserDashboard,
});

function useAppointments() {
  return useQuery({
    queryKey: ["appointments", "mine"],
    queryFn: async () => {
      const { data: auth } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from("appointments")
        .select("id,starts_at,consultation_type,status,reason,is_demo,doctor_profiles(full_name,specialties(name),hospitals(name))")
        .eq("patient_id", auth.user?.id ?? "")
        .order("starts_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data;
    },
  });
}

function useAssessments() {
  return useQuery({
    queryKey: ["assessments"],
    queryFn: async (): Promise<Assessment[]> => {
      const { data, error } = await supabase.from("assessments").select(ASSESSMENT_COLUMNS).order("created_at", { ascending: false }).limit(100);
      if (error) throw error;
      return data;
    },
  });
}

function UserDashboard() {
  const { user } = useAuth();
  const { tab = "overview" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: profile } = useQuery({
    queryKey: ["profile"],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("full_name,phone,language,is_active,consent_ai_processing,consent_save_history").eq("id", user?.id ?? "").maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const notifications = useNotifications();
  const unread = (notifications.data ?? []).filter((n) => !n.is_read).length;

  const tabs: TabDef[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "appointments", label: "Appointments", icon: CalendarClock },
    { id: "assessments", label: "Assessments", icon: ClipboardList },
    { id: "saved", label: "Saved hospitals", icon: Bookmark },
    { id: "notifications", label: "Notifications", icon: Bell, badge: unread },
    { id: "profile", label: "Profile & privacy", icon: UserRound },
  ];
  const first = profile?.full_name?.split(" ")[0];

  return (
    <DashboardShell
      eyebrow="My dashboard"
      title={first ? `Welcome back, ${first}` : "Welcome back"}
      subtitle="Your health conversations, assessments and appointments in one place."
      tabs={tabs}
      active={tab}
      onChange={(id) => void navigate({ to: ".", search: id === "overview" ? {} : { tab: id }, replace: true })}
    >
      {profile && !profile.is_active && (
        <p role="alert" className="rounded-2xl border border-destructive/40 bg-emergency-soft p-4 text-sm text-destructive">Your account is suspended. You can view your records but cannot book appointments or use the AI assistant.</p>
      )}
      {tab === "overview" && <Overview />}
      {tab === "appointments" && <Appointments />}
      {tab === "assessments" && <Assessments />}
      {tab === "saved" && <Saved />}
      {tab === "notifications" && <NotificationsPanel />}
      {tab === "profile" && <Profile />}
    </DashboardShell>
  );
}

const ACTIONS = [
  { to: "/assistant", icon: MessageSquareText, label: "AI Assistant", hint: "Talk through symptoms" },
  { to: "/injury-check", icon: Camera, label: "Injury photo check", hint: "Upload a photo" },
  { to: "/hospitals", icon: MapPin, label: "Nearby hospitals", hint: "Map and directions" },
  { to: "/doctors", icon: Stethoscope, label: "Find a doctor", hint: "By specialty" },
  { to: "/telehealth", icon: Video, label: "Telehealth", hint: "Voice or text" },
] as const;

function Overview() {
  const appts = useAppointments();
  const assessments = useAssessments();
  const upcoming = (appts.data ?? []).filter((a) => new Date(a.starts_at) > new Date() && ["requested", "confirmed"].includes(a.status)).reverse();
  const counts = ["non_urgent", "urgent", "emergency"].map((u) => ({ urgency: u, label: u === "non_urgent" ? "Non-urgent" : u === "urgent" ? "Urgent" : "Emergency", n: (assessments.data ?? []).filter((a) => a.urgency === u).length }));
  const colors: Record<string, string> = { non_urgent: "var(--success)", urgent: "var(--warning)", emergency: "var(--destructive)" };

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {ACTIONS.map((a) => (
          <Link key={a.to} to={a.to} className="tilt-card rounded-3xl border bg-card p-4 shadow-soft">
            <span className="flex size-10 items-center justify-center rounded-2xl bg-accent text-primary"><a.icon className="size-5" aria-hidden="true" /></span>
            <p className="mt-3 font-semibold leading-tight">{a.label}</p>
            <p className="text-xs text-muted-foreground">{a.hint}</p>
          </Link>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="Upcoming appointments" value={upcoming.length} icon={CalendarClock} />
        <Stat label="Assessments saved" value={assessments.data?.length ?? 0} icon={ClipboardList} />
        <div className="col-span-2 lg:col-span-1"><Stat label="Completed visits" value={(appts.data ?? []).filter((a) => a.status === "completed").length} icon={Stethoscope} /></div>
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <Panel title="Upcoming appointments" action={<Button asChild size="sm" className="h-9"><Link to="/book">Book</Link></Button>}>
          {appts.isLoading ? <Loading /> : appts.error ? <ErrorNote error={appts.error} /> : upcoming.length === 0 ? (
            <Empty title="Nothing booked" hint="Request an appointment with a doctor." />
          ) : (
            <ol className="relative space-y-4 border-l-2 border-accent pl-5">
              {upcoming.slice(0, 4).map((a) => (
                <li key={a.id} className="relative">
                  <span className="absolute -left-[27px] top-1.5 size-3 rounded-full bg-gradient-primary ring-4 ring-card" aria-hidden="true" />
                  <p className="text-sm font-semibold text-primary">{fmtDateTime(a.starts_at)}</p>
                  <p className="font-medium">{a.doctor_profiles?.full_name}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                    {a.doctor_profiles?.specialties?.name} · {a.consultation_type === "telehealth" ? "Telehealth" : (a.doctor_profiles?.hospitals?.name ?? "In person")}
                    <StatusBadge status={a.status} />
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Panel>
        <Panel title="Health overview">
          {(assessments.data?.length ?? 0) === 0 ? (
            <Empty title="No assessments yet" hint="Your injury checks are summarised here by urgency."><Button asChild variant="outline" className="h-10"><Link to="/injury-check">Start an injury check</Link></Button></Empty>
          ) : (
            <div className="h-52" role="img" aria-label={`Assessments by urgency: ${counts.map((c) => `${c.n} ${c.label}`).join(", ")}`}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={counts} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                  <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} />
                  <Tooltip cursor={{ fill: "var(--muted)" }} contentStyle={{ borderRadius: 12, border: "1px solid var(--border)" }} />
                  <Bar dataKey="n" name="Assessments" radius={[10, 10, 0, 0]}>
                    {counts.map((c) => <Cell key={c.urgency} fill={colors[c.urgency] ?? "var(--primary)"} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}

function Appointments() {
  const queryClient = useQueryClient();
  const { data = [], isLoading, error } = useAppointments();

  async function setStatus(id: string, status: "cancelled" | "reschedule_requested") {
    const { error: err } = await supabase.from("appointments").update({ status }).eq("id", id);
    if (err) return void toast.error(err.message || "That could not be changed.");
    toast.success(status === "cancelled" ? "Appointment cancelled" : "Reschedule requested");
    void queryClient.invalidateQueries({ queryKey: ["appointments"] });
  }

  return (
    <Panel title="My appointments" action={<Button asChild size="sm" className="h-9"><Link to="/book">Book new</Link></Button>}>
      {isLoading ? <Loading /> : error ? <ErrorNote error={error} /> : data.length === 0 ? (
        <Empty title="No appointments yet" hint="Find a doctor and request your first appointment."><Button asChild className="h-10"><Link to="/doctors">Find a doctor</Link></Button></Empty>
      ) : (
        <ul className="space-y-3">
          {data.map((a) => {
            const active = ["requested", "confirmed", "reschedule_requested"].includes(a.status);
            return (
              <li key={a.id} className="rounded-2xl border p-4">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">{a.doctor_profiles?.full_name}</p>
                    <p className="text-sm text-muted-foreground">{a.doctor_profiles?.specialties?.name} · {a.consultation_type === "telehealth" ? "Telehealth" : (a.doctor_profiles?.hospitals?.name ?? "In person")}</p>
                    <p className="mt-1 text-sm font-medium text-primary">{fmtDateTime(a.starts_at)}</p>
                    {a.reason && <p className="mt-1 text-sm text-muted-foreground">Reason: {a.reason}</p>}
                  </div>
                  <StatusBadge status={a.status} />
                </div>
                {active && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {a.status !== "reschedule_requested" && <Button variant="outline" size="sm" className="h-9" onClick={() => void setStatus(a.id, "reschedule_requested")}>Ask to reschedule</Button>}
                    <Button variant="outline" size="sm" className="h-9 text-destructive" onClick={() => void setStatus(a.id, "cancelled")}>Cancel</Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

function Assessments() {
  const queryClient = useQueryClient();
  const { data = [], isLoading, error } = useAssessments();
  const [open, setOpen] = useState<string | null>(null);

  async function remove(a: Assessment) {
    const { error: err } = await supabase.from("assessments").delete().eq("id", a.id);
    if (err) return void toast.error("That assessment could not be deleted.");
    if (a.image_path) await supabase.storage.from("injury-photos").remove([a.image_path]);
    toast.success("Assessment deleted");
    void queryClient.invalidateQueries({ queryKey: ["assessments"] });
  }

  return (
    <Panel title="Assessment history" action={<Button asChild size="sm" className="h-9"><Link to="/injury-check"><Camera aria-hidden="true" /> New check</Link></Button>}>
      {isLoading ? <Loading /> : error ? <ErrorNote error={error} /> : data.length === 0 ? (
        <Empty title="No assessments yet" hint="Injury photo checks you run are saved here." />
      ) : (
        <ul className="space-y-3">
          {data.map((a) => (
            <li key={a.id} className="rounded-2xl border p-4">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                <button type="button" className="min-w-0 text-left" onClick={() => setOpen(open === a.id ? null : a.id)} aria-expanded={open === a.id}>
                  <p className="truncate font-medium">{a.description || "Photo-only check"}</p>
                  <p className="text-xs text-muted-foreground">{fmtDate(a.created_at)} · tap to {open === a.id ? "hide" : "view"}</p>
                </button>
                <div className="flex items-center gap-1">
                  <UrgencyBadge urgency={a.urgency} />
                  <Button variant="ghost" size="icon" aria-label="Delete this assessment" onClick={() => void remove(a)}><Trash2 className="text-muted-foreground" /></Button>
                </div>
              </div>
              {open === a.id && <div className="mt-4 border-t pt-4"><AssessmentView assessment={a} /></div>}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function Saved() {
  const queryClient = useQueryClient();
  const { data = [], isLoading, error } = useQuery({
    queryKey: ["saved-hospitals"],
    queryFn: async () => {
      const { data: rows, error: err } = await supabase.from("saved_hospitals").select("hospital_id,hospitals(id,name,address,phone,latitude,longitude)").order("created_at", { ascending: false });
      if (err) throw err;
      return rows.flatMap((r) => (r.hospitals ? [r.hospitals] : []));
    },
  });
  async function remove(id: string) {
    const { error: err } = await supabase.from("saved_hospitals").delete().eq("hospital_id", id);
    if (err) return void toast.error("That could not be removed.");
    void queryClient.invalidateQueries({ queryKey: ["saved-hospitals"] });
    void queryClient.invalidateQueries({ queryKey: ["saved-ids"] });
  }
  return (
    <Panel title="Saved hospitals" action={<Button asChild size="sm" variant="outline" className="h-9"><Link to="/hospitals">Find hospitals</Link></Button>}>
      {isLoading ? <Loading /> : error ? <ErrorNote error={error} /> : data.length === 0 ? (
        <Empty title="No saved hospitals" hint="Tap Save on any hospital to keep it here." />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {data.map((h) => (
            <li key={h.id} className="rounded-2xl border p-4">
              <p className="font-semibold">{h.name}</p>
              <p className="text-sm text-muted-foreground">{h.address}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {h.phone && <Button asChild variant="outline" size="sm" className="h-9"><a href={`tel:${h.phone.replace(/[^+\d]/g, "")}`}>Call</a></Button>}
                <Button asChild size="sm" className="h-9"><a href={directionsUrl(h)} target="_blank" rel="noreferrer">Directions</a></Button>
                <Button variant="ghost" size="sm" className="h-9" onClick={() => void remove(h.id)}>Remove</Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function Profile() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data: profile, isLoading } = useQuery({
    queryKey: ["profile"],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("full_name,phone,language,is_active,consent_ai_processing,consent_save_history").eq("id", user?.id ?? "").maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const [form, setForm] = useState({ full_name: "", phone: "" });
  useEffect(() => {
    if (profile) setForm({ full_name: profile.full_name, phone: profile.phone ?? "" });
  }, [profile]);

  async function update(patch: { full_name?: string; phone?: string | null; consent_ai_processing?: boolean; consent_save_history?: boolean }, msg: string) {
    const { error } = await supabase.from("profiles").update(patch).eq("id", user?.id ?? "");
    if (error) return void toast.error("Your changes could not be saved.");
    toast.success(msg);
    void queryClient.invalidateQueries({ queryKey: ["profile"] });
  }

  function save(e: FormEvent) {
    e.preventDefault();
    const name = form.full_name.trim();
    if (name.length < 2 || name.length > 100) return void toast.error("Enter your full name");
    void update({ full_name: name, phone: form.phone.trim().slice(0, 20) || null }, "Profile saved");
  }

  async function deleteHistory() {
    const [a, b] = await Promise.all([
      supabase.from("chat_threads").delete().eq("user_id", user?.id ?? ""),
      supabase.from("assessments").delete().eq("user_id", user?.id ?? ""),
    ]);
    if (a.error || b.error) return void toast.error("Your history could not be fully deleted.");
    toast.success("Conversations and assessments deleted");
    void queryClient.invalidateQueries();
  }

  if (isLoading) return <Loading />;
  return (
    <>
      <Panel title="Profile">
        <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
          <div><Label htmlFor="p-name">Full name</Label><Input id="p-name" className="mt-1.5 h-11 rounded-xl" value={form.full_name} onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))} /></div>
          <div><Label htmlFor="p-phone">Phone</Label><Input id="p-phone" type="tel" className="mt-1.5 h-11 rounded-xl" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} /></div>
          <div className="sm:col-span-2"><Label htmlFor="p-email">Email</Label><Input id="p-email" className="mt-1.5 h-11 rounded-xl" value={user?.email ?? ""} disabled /></div>
          <div className="sm:col-span-2"><Button type="submit" className="h-11">Save profile</Button></div>
        </form>
      </Panel>
      <Panel title="Privacy & consent">
        <div className="space-y-5">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
            <div>
              <Label htmlFor="c-ai" className="text-base">Allow AI processing</Label>
              <p className="text-sm text-muted-foreground">Your messages and photos are sent to an AI model to produce guidance. Turning this off disables the assistant and photo checks.</p>
            </div>
            <Switch id="c-ai" checked={profile?.consent_ai_processing ?? true} onCheckedChange={(v) => void update({ consent_ai_processing: v }, v ? "AI processing allowed" : "AI processing turned off")} />
          </div>
          <div className="border-t pt-5">
            <p className="font-medium">Delete my health history</p>
            <p className="text-sm text-muted-foreground">Permanently removes all your AI conversations and saved assessments. Appointments are kept.</p>
            <Button variant="outline" className="mt-3 h-10 text-destructive" onClick={() => { if (window.confirm("Delete all your conversations and assessments? This cannot be undone.")) void deleteHistory(); }}>Delete conversations and assessments</Button>
          </div>
          <p className="text-sm text-muted-foreground">Read the full <Link to="/safety" className="font-semibold text-primary underline underline-offset-2">privacy notice and medical disclaimer</Link>.</p>
        </div>
      </Panel>
    </>
  );
}
