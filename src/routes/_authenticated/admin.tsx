import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Activity, Bot, Building2, CalendarDays, ClipboardList, LayoutDashboard, ScrollText, Settings, ShieldAlert, Siren, Stethoscope, Tags, Users } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { z } from "zod";
import { DashboardShell, Empty, ErrorNote, Loading, Panel, Stat, type TabDef } from "@/components/dashboard/Shell";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { PageBody, PageHeader } from "@/components/site/PageHeader";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { STATUS_LABEL, fmtDateTime } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/admin")({
  validateSearch: z.object({ tab: z.string().optional() }),
  head: () => ({ meta: [{ title: "Admin — Medinexa AI" }, { name: "robots", content: "noindex" }] }),
  component: AdminPage,
});

const statsSchema = z.object({
  users: z.number(),
  suspended_users: z.number(),
  doctors: z.number(),
  pending_doctors: z.number(),
  hospitals: z.number(),
  appointments: z.number(),
  appointments_by_status: z.record(z.string(), z.number()),
  assessments: z.number(),
  assessments_by_urgency: z.record(z.string(), z.number()),
  chat_messages: z.number(),
  chat_messages_7d: z.number(),
  emergency_flags_7d: z.number(),
});

function useStats() {
  return useQuery({
    queryKey: ["admin", "stats"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_stats");
      if (error) throw error;
      return statsSchema.parse(data);
    },
  });
}

function AdminPage() {
  const { isAdmin, loading, rolesReady } = useAuth();
  const { tab = "overview" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const stats = useStats();

  // The page hides itself for non-admins; the database refuses their requests regardless.
  if (loading || !rolesReady) return <><PageHeader title="Admin" /><PageBody><Loading /></PageBody></>;
  if (!isAdmin) {
    return (
      <PageHeader eyebrow="Admin" title="Admins only" description="Your account does not have administrator access.">
        <Button asChild><Link to="/dashboard">Go to my dashboard</Link></Button>
      </PageHeader>
    );
  }

  const tabs: TabDef[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "users", label: "Users", icon: Users },
    { id: "doctors", label: "Doctors", icon: Stethoscope, badge: stats.data?.pending_doctors ?? 0 },
    { id: "hospitals", label: "Hospitals", icon: Building2 },
    { id: "specialties", label: "Specialties", icon: Tags },
    { id: "appointments", label: "Appointments", icon: CalendarDays },
    { id: "ai", label: "AI & reports", icon: Bot },
    { id: "audit", label: "Audit log", icon: ScrollText },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  return (
    <DashboardShell
      eyebrow="Admin"
      title="Platform administration"
      subtitle="Users, doctors, hospitals, appointments and settings."
      tabs={tabs}
      active={tab}
      onChange={(id) => void navigate({ to: ".", search: id === "overview" ? {} : { tab: id }, replace: true })}
    >
      {tab === "overview" && <Overview />}
      {tab === "users" && <UsersTab />}
      {tab === "doctors" && <DoctorsTab />}
      {tab === "hospitals" && <HospitalsTab />}
      {tab === "specialties" && <SpecialtiesTab />}
      {tab === "appointments" && <AppointmentsTab />}
      {tab === "ai" && <AiTab />}
      {tab === "audit" && <AuditTab />}
      {tab === "settings" && <SettingsTab />}
    </DashboardShell>
  );
}

function Overview() {
  const { data, isLoading, error } = useStats();
  if (isLoading) return <Loading />;
  if (error || !data) return <ErrorNote error={error} />;
  const chart = Object.keys(STATUS_LABEL).map((s) => ({ label: STATUS_LABEL[s] ?? s, n: data.appointments_by_status[s] ?? 0 }));
  return (
    <>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat label="Registered users" value={data.users} icon={Users} />
        <Stat label="Verified doctors" value={data.doctors} icon={Stethoscope} />
        <Stat label="Doctors awaiting review" value={data.pending_doctors} icon={ShieldAlert} tone={data.pending_doctors ? "warn" : undefined} />
        <Stat label="Hospitals" value={data.hospitals} icon={Building2} />
        <Stat label="Appointments" value={data.appointments} icon={CalendarDays} />
        <Stat label="Injury assessments" value={data.assessments} icon={ClipboardList} />
        <Stat label="AI messages (7 days)" value={data.chat_messages_7d} icon={Activity} />
        <Stat label="Emergency flags (7 days)" value={data.emergency_flags_7d} icon={Siren} tone={data.emergency_flags_7d ? "danger" : undefined} />
      </div>
      <Panel title="Appointments by status">
        {data.appointments === 0 ? <Empty title="No appointments yet" /> : (
          <div className="h-60" role="img" aria-label={`Appointments by status: ${chart.map((c) => `${c.n} ${c.label}`).join(", ")}`}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} interval={0} angle={-20} textAnchor="end" height={50} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} />
                <Tooltip cursor={{ fill: "var(--muted)" }} contentStyle={{ borderRadius: 12, border: "1px solid var(--border)" }} />
                <Bar dataKey="n" name="Appointments" fill="var(--primary)" radius={[10, 10, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Panel>
    </>
  );
}

function UsersTab() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [q, setQ] = useState("");
  const [grant, setGrant] = useState<{ email: string; role: "admin" | "doctor" }>({ email: "", role: "admin" });
  const { data, isLoading, error } = useQuery({
    queryKey: ["admin", "users"],
    queryFn: async () => {
      const [p, r, g] = await Promise.all([
        supabase.from("profiles").select("id,email,full_name,phone,is_active,created_at").order("created_at", { ascending: false }).limit(500),
        supabase.from("user_roles").select("user_id,role"),
        supabase.from("role_grants").select("email,role").order("created_at", { ascending: false }),
      ]);
      if (p.error) throw p.error;
      if (r.error) throw r.error;
      if (g.error) throw g.error;
      return { profiles: p.data, roles: r.data, grants: g.data };
    },
  });
  const refresh = () => void queryClient.invalidateQueries({ queryKey: ["admin"] });

  async function setActive(id: string, is_active: boolean) {
    const { error: err } = await supabase.from("profiles").update({ is_active }).eq("id", id);
    if (err) return void toast.error("That account could not be updated.");
    toast.success(is_active ? "Account activated" : "Account suspended");
    refresh();
  }
  async function setAdmin(id: string, make: boolean) {
    const { error: err } = make
      ? await supabase.from("user_roles").insert({ user_id: id, role: "admin" })
      : await supabase.from("user_roles").delete().eq("user_id", id).eq("role", "admin");
    if (err) return void toast.error("That role could not be changed.");
    toast.success(make ? "Admin access granted" : "Admin access removed");
    refresh();
  }
  async function addGrant(e: FormEvent) {
    e.preventDefault();
    const email = z.string().trim().toLowerCase().email().safeParse(grant.email);
    if (!email.success) return void toast.error("Enter a valid email address");
    const { error: err } = await supabase.from("role_grants").insert({ email: email.data, role: grant.role });
    if (err) return void toast.error(err.code === "23505" ? "That email is already pre-approved." : "That could not be saved.");
    toast.success("Email pre-approved");
    setGrant({ email: "", role: grant.role });
    refresh();
  }
  async function removeGrant(email: string) {
    const { error: err } = await supabase.from("role_grants").delete().eq("email", email);
    if (err) return void toast.error("That could not be removed.");
    refresh();
  }

  const rows = (data?.profiles ?? []).filter((p) => `${p.full_name} ${p.email ?? ""}`.toLowerCase().includes(q.trim().toLowerCase()));
  const rolesOf = (id: string) => (data?.roles ?? []).filter((r) => r.user_id === id).map((r) => r.role as string);

  return (
    <>
      <Panel title="Users" action={<Input className="h-10 w-40 rounded-full sm:w-64" placeholder="Search name or email" aria-label="Search users" value={q} onChange={(e) => setQ(e.target.value)} />}>
        {isLoading ? <Loading /> : error ? <ErrorNote error={error} /> : rows.length === 0 ? <Empty title="No users found" /> : (
          <ul className="divide-y">
            {rows.map((p) => {
              const roles = rolesOf(p.id);
              const self = p.id === user?.id;
              return (
                <li key={p.id} className="grid gap-2 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{p.full_name || "(no name)"} {self && <span className="text-xs text-muted-foreground">· you</span>}</p>
                    <p className="truncate text-sm text-muted-foreground">{p.email}</p>
                    <div className="mt-1 flex flex-wrap gap-1.5 text-xs">
                      {roles.map((r) => <span key={r} className="rounded-full bg-accent px-2 py-0.5 font-medium capitalize text-accent-foreground">{r === "user" ? "patient" : r}</span>)}
                      {!p.is_active && <span className="rounded-full bg-emergency-soft px-2 py-0.5 font-medium text-destructive">Suspended</span>}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" size="sm" className="h-9" disabled={self} onClick={() => void setAdmin(p.id, !roles.includes("admin"))}>{roles.includes("admin") ? "Remove admin" : "Make admin"}</Button>
                    <Button variant="outline" size="sm" className={p.is_active ? "h-9 text-destructive" : "h-9"} disabled={self} onClick={() => void setActive(p.id, !p.is_active)}>{p.is_active ? "Suspend" : "Activate"}</Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
      <Panel title="Pre-approve an email">
        <p className="mb-4 text-sm text-muted-foreground">The role is given automatically when someone signs up with this email, or straight away if they already have an account.</p>
        <form onSubmit={addGrant} className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_10rem_auto] sm:items-end">
          <div><Label htmlFor="g-email">Email</Label><Input id="g-email" type="email" className="mt-1.5 h-11 rounded-xl" value={grant.email} onChange={(e) => setGrant((g) => ({ ...g, email: e.target.value }))} /></div>
          <div>
            <Label>Role</Label>
            <Select value={grant.role} onValueChange={(v) => setGrant((g) => ({ ...g, role: v === "doctor" ? "doctor" : "admin" }))}>
              <SelectTrigger className="mt-1.5 h-11 w-full rounded-xl" aria-label="Role"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="admin">Admin</SelectItem><SelectItem value="doctor">Doctor</SelectItem></SelectContent>
            </Select>
          </div>
          <Button type="submit" className="h-11">Pre-approve</Button>
        </form>
        {(data?.grants.length ?? 0) > 0 && (
          <ul className="mt-4 divide-y text-sm">
            {data?.grants.map((g) => (
              <li key={g.email} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2">
                <span className="truncate">{g.email} · <span className="capitalize">{g.role}</span></span>
                <Button variant="ghost" size="sm" className="h-8" onClick={() => void removeGrant(g.email)}>Remove</Button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}

function DoctorsTab() {
  const queryClient = useQueryClient();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const { data = [], isLoading, error } = useQuery({
    queryKey: ["admin", "doctors"],
    queryFn: async () => {
      const { data: rows, error: err } = await supabase
        .from("doctor_profiles")
        .select("id,full_name,qualifications,experience_years,verification_status,is_demo,user_id,specialties(name),hospitals(name),doctor_verification_notes(notes)")
        .order("created_at", { ascending: false });
      if (err) throw err;
      return rows;
    },
  });

  async function verify(id: string, status: "approved" | "rejected" | "pending") {
    const note = notes[id];
    if (note !== undefined) {
      const { error: nerr } = await supabase.from("doctor_verification_notes").upsert({ doctor_id: id, notes: note.trim().slice(0, 1000) });
      if (nerr) return void toast.error("The note could not be saved.");
    }
    const { error: err } = await supabase.from("doctor_profiles").update({ verification_status: status }).eq("id", id);
    if (err) return void toast.error("That doctor could not be updated.");
    toast.success(`Doctor ${status}`);
    void queryClient.invalidateQueries({ queryKey: ["admin"] });
    void queryClient.invalidateQueries({ queryKey: ["doctors"] });
  }
  async function remove(id: string) {
    if (!window.confirm("Delete this doctor and their appointments?")) return;
    const { error: err } = await supabase.from("doctor_profiles").delete().eq("id", id);
    if (err) return void toast.error("That doctor could not be deleted.");
    void queryClient.invalidateQueries({ queryKey: ["admin"] });
    void queryClient.invalidateQueries({ queryKey: ["doctors"] });
  }

  const pending = data.filter((d) => d.verification_status === "pending");
  const rest = data.filter((d) => d.verification_status !== "pending");
  const row = (d: (typeof data)[number]) => (
    <li key={d.id} className="rounded-2xl border p-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <p className="font-semibold">{d.full_name}</p>
          <p className="text-sm text-muted-foreground">{d.specialties?.name ?? "No specialty"} · {d.hospitals?.name ?? "No hospital"}</p>
          <p className="text-sm text-muted-foreground">{d.qualifications || "No qualifications given"} · {d.experience_years} yrs</p>
          <p className="mt-1 text-xs text-muted-foreground">{d.is_demo ? "Sample record" : d.user_id ? "Registered doctor account" : "Added without an account"}</p>
        </div>
        <span className={d.verification_status === "approved" ? "rounded-full bg-success-soft px-2.5 py-1 text-xs font-semibold capitalize text-success" : d.verification_status === "rejected" ? "rounded-full bg-emergency-soft px-2.5 py-1 text-xs font-semibold capitalize text-destructive" : "rounded-full bg-warning-soft px-2.5 py-1 text-xs font-semibold capitalize text-warning-foreground"}>{d.verification_status}</span>
      </div>
      <div className="mt-3">
        <Label htmlFor={`vn-${d.id}`} className="text-xs">Note to the doctor (optional)</Label>
        <Input id={`vn-${d.id}`} className="mt-1 h-10 rounded-xl" value={notes[d.id] ?? d.doctor_verification_notes?.notes ?? ""} onChange={(e) => setNotes((n) => ({ ...n, [d.id]: e.target.value }))} />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {d.verification_status !== "approved" && <Button size="sm" className="h-9" onClick={() => void verify(d.id, "approved")}>Approve</Button>}
        {d.verification_status !== "rejected" && <Button size="sm" variant="outline" className="h-9 text-destructive" onClick={() => void verify(d.id, "rejected")}>{d.verification_status === "approved" ? "Revoke" : "Reject"}</Button>}
        <Button size="sm" variant="ghost" className="h-9" onClick={() => void remove(d.id)}>Delete</Button>
      </div>
    </li>
  );

  if (isLoading) return <Loading />;
  if (error) return <ErrorNote error={error} />;
  return (
    <>
      <Panel title={`Awaiting verification (${pending.length})`}>
        {pending.length === 0 ? <Empty title="No applications waiting" hint="New doctor applications appear here." /> : <ul className="space-y-3">{pending.map(row)}</ul>}
      </Panel>
      <Panel title="All doctors">{rest.length === 0 ? <Empty title="No doctors yet" /> : <ul className="space-y-3">{rest.map(row)}</ul>}</Panel>
    </>
  );
}

type HospitalForm = { id: string | null; name: string; address: string; city: string; latitude: string; longitude: string; phone: string; facility_type: string; departments: string; emergency_services: boolean; source: string };
const NEW_HOSPITAL: HospitalForm = { id: null, name: "", address: "", city: "Dhaka", latitude: "", longitude: "", phone: "", facility_type: "government", departments: "", emergency_services: false, source: "Added by admin" };

function HospitalsTab() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<HospitalForm | null>(null);
  const { data = [], isLoading, error } = useQuery({
    queryKey: ["admin", "hospitals"],
    queryFn: async () => {
      const { data: rows, error: err } = await supabase.from("hospitals").select("id,name,address,city,latitude,longitude,phone,facility_type,departments,emergency_services,is_active,is_demo,source,last_verified").order("name");
      if (err) throw err;
      return rows;
    },
  });
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["admin"] });
    void queryClient.invalidateQueries({ queryKey: ["hospitals"] });
  };

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    const lat = Number(form.latitude);
    const lng = Number(form.longitude);
    if (form.name.trim().length < 2 || !form.address.trim() || !form.city.trim()) return void toast.error("Name, address and city are required");
    if (!form.latitude || !form.longitude || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return void toast.error("Enter a valid latitude and longitude");
    const row = {
      name: form.name.trim().slice(0, 200),
      address: form.address.trim().slice(0, 300),
      city: form.city.trim().slice(0, 80),
      latitude: lat,
      longitude: lng,
      phone: form.phone.trim().slice(0, 30) || null,
      facility_type: form.facility_type,
      departments: form.departments.split(",").map((d) => d.trim()).filter(Boolean).slice(0, 30),
      emergency_services: form.emergency_services,
      source: form.source.trim().slice(0, 100) || "Added by admin",
    };
    const { error: err } = form.id ? await supabase.from("hospitals").update(row).eq("id", form.id) : await supabase.from("hospitals").insert(row);
    if (err) return void toast.error("The hospital could not be saved.");
    toast.success("Hospital saved");
    setForm(null);
    refresh();
  }
  async function patch(id: string, p: { is_active?: boolean; is_demo?: boolean; last_verified?: string; source?: string }, msg: string) {
    const { error: err } = await supabase.from("hospitals").update(p).eq("id", id);
    if (err) return void toast.error("That hospital could not be updated.");
    toast.success(msg);
    refresh();
  }
  async function remove(id: string) {
    if (!window.confirm("Delete this hospital?")) return;
    const { error: err } = await supabase.from("hospitals").delete().eq("id", id);
    if (err) return void toast.error("That hospital could not be deleted.");
    refresh();
  }
  const f = <K extends keyof HospitalForm>(k: K, v: HospitalForm[K]) => setForm((x) => (x ? { ...x, [k]: v } : x));

  return (
    <Panel title="Hospitals" action={<Button className="h-10" onClick={() => setForm(NEW_HOSPITAL)}>Add hospital</Button>}>
      {isLoading ? <Loading /> : error ? <ErrorNote error={error} /> : data.length === 0 ? <Empty title="No hospitals yet" /> : (
        <ul className="divide-y">
          {data.map((h) => (
            <li key={h.id} className="grid gap-2 py-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
              <div className="min-w-0">
                <p className="truncate font-medium">{h.name}</p>
                <p className="truncate text-sm text-muted-foreground">{h.address} · {h.phone ?? "no phone"}</p>
                <div className="mt-1 flex flex-wrap gap-1.5 text-xs">
                  <span className="rounded-full bg-muted px-2 py-0.5 capitalize">{h.facility_type}</span>
                  {h.is_demo ? <span className="rounded-full bg-warning-soft px-2 py-0.5 text-warning-foreground">Demo · unverified</span> : <span className="rounded-full bg-success-soft px-2 py-0.5 text-success">Verified {h.last_verified ? new Date(h.last_verified).toLocaleDateString("en-GB") : ""}</span>}
                  {!h.is_active && <span className="rounded-full bg-emergency-soft px-2 py-0.5 text-destructive">Hidden</span>}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" className="h-9" onClick={() => setForm({ id: h.id, name: h.name, address: h.address, city: h.city, latitude: String(h.latitude), longitude: String(h.longitude), phone: h.phone ?? "", facility_type: h.facility_type, departments: h.departments.join(", "), emergency_services: h.emergency_services, source: h.source })}>Edit</Button>
                {h.is_demo && <Button variant="outline" size="sm" className="h-9" onClick={() => void patch(h.id, { is_demo: false, last_verified: new Date().toISOString(), source: "Verified by admin" }, "Marked as verified")}>Mark verified</Button>}
                <Button variant="outline" size="sm" className="h-9" onClick={() => void patch(h.id, { is_active: !h.is_active }, h.is_active ? "Hospital hidden" : "Hospital shown")}>{h.is_active ? "Hide" : "Show"}</Button>
                <Button variant="ghost" size="sm" className="h-9 text-destructive" onClick={() => void remove(h.id)}>Delete</Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Dialog open={form !== null} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{form?.id ? "Edit hospital" : "Add hospital"}</DialogTitle>
            <DialogDescription>Only enter details you have confirmed with the hospital.</DialogDescription>
          </DialogHeader>
          {form && (
            <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2"><Label htmlFor="h-name">Name</Label><Input id="h-name" className="mt-1.5 h-11 rounded-xl" value={form.name} onChange={(e) => f("name", e.target.value)} /></div>
              <div className="sm:col-span-2"><Label htmlFor="h-addr">Address</Label><Input id="h-addr" className="mt-1.5 h-11 rounded-xl" value={form.address} onChange={(e) => f("address", e.target.value)} /></div>
              <div><Label htmlFor="h-city">City</Label><Input id="h-city" className="mt-1.5 h-11 rounded-xl" value={form.city} onChange={(e) => f("city", e.target.value)} /></div>
              <div><Label htmlFor="h-phone">Phone</Label><Input id="h-phone" className="mt-1.5 h-11 rounded-xl" value={form.phone} onChange={(e) => f("phone", e.target.value)} /></div>
              <div><Label htmlFor="h-lat">Latitude</Label><Input id="h-lat" inputMode="decimal" className="mt-1.5 h-11 rounded-xl" value={form.latitude} onChange={(e) => f("latitude", e.target.value)} /></div>
              <div><Label htmlFor="h-lng">Longitude</Label><Input id="h-lng" inputMode="decimal" className="mt-1.5 h-11 rounded-xl" value={form.longitude} onChange={(e) => f("longitude", e.target.value)} /></div>
              <div>
                <Label>Type</Label>
                <Select value={form.facility_type} onValueChange={(v) => f("facility_type", v)}>
                  <SelectTrigger className="mt-1.5 h-11 w-full rounded-xl" aria-label="Type"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="government">Government</SelectItem><SelectItem value="private">Private</SelectItem></SelectContent>
                </Select>
              </div>
              <div><Label htmlFor="h-src">Source of information</Label><Input id="h-src" className="mt-1.5 h-11 rounded-xl" value={form.source} onChange={(e) => f("source", e.target.value)} /></div>
              <div className="sm:col-span-2"><Label htmlFor="h-dept">Departments (comma separated)</Label><Input id="h-dept" className="mt-1.5 h-11 rounded-xl" value={form.departments} onChange={(e) => f("departments", e.target.value)} /></div>
              <label className="flex items-center gap-2 sm:col-span-2"><Checkbox checked={form.emergency_services} onCheckedChange={(v) => f("emergency_services", v === true)} /> Has an emergency department</label>
              <DialogFooter className="sm:col-span-2">
                <Button type="button" variant="outline" className="h-11" onClick={() => setForm(null)}>Cancel</Button>
                <Button type="submit" className="h-11">Save hospital</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </Panel>
  );
}

function SpecialtiesTab() {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const { data = [], isLoading, error } = useQuery({
    queryKey: ["admin", "specialties"],
    queryFn: async () => {
      const { data: rows, error: err } = await supabase.from("specialties").select("id,name,description").order("name");
      if (err) throw err;
      return rows;
    },
  });
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["admin", "specialties"] });
    void queryClient.invalidateQueries({ queryKey: ["specialties"] });
  };
  async function add(e: FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) return void toast.error("Enter a specialty name");
    const { error: err } = await supabase.from("specialties").insert({ name: name.trim().slice(0, 80), description: description.trim().slice(0, 200) });
    if (err) return void toast.error(err.code === "23505" ? "That specialty already exists." : "The specialty could not be added.");
    setName("");
    setDescription("");
    refresh();
  }
  async function remove(id: string) {
    const { error: err } = await supabase.from("specialties").delete().eq("id", id);
    if (err) return void toast.error("That specialty could not be deleted.");
    refresh();
  }
  return (
    <Panel title="Specialties">
      <form onSubmit={add} className="mb-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_auto] sm:items-end">
        <div><Label htmlFor="s-name">Name</Label><Input id="s-name" className="mt-1.5 h-11 rounded-xl" value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div><Label htmlFor="s-desc">Description</Label><Input id="s-desc" className="mt-1.5 h-11 rounded-xl" value={description} onChange={(e) => setDescription(e.target.value)} /></div>
        <Button type="submit" className="h-11">Add specialty</Button>
      </form>
      {isLoading ? <Loading /> : error ? <ErrorNote error={error} /> : (
        <ul className="divide-y">
          {data.map((s) => (
            <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2.5">
              <div className="min-w-0"><p className="font-medium">{s.name}</p><p className="truncate text-sm text-muted-foreground">{s.description}</p></div>
              <Button variant="ghost" size="sm" className="h-9 text-destructive" onClick={() => void remove(s.id)}>Delete</Button>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function AppointmentsTab() {
  const queryClient = useQueryClient();
  const { data = [], isLoading, error } = useQuery({
    queryKey: ["admin", "appointments"],
    queryFn: async () => {
      const { data: rows, error: err } = await supabase
        .from("appointments")
        .select("id,starts_at,status,consultation_type,patient_name,is_demo,doctor_profiles(full_name)")
        .order("starts_at", { ascending: false })
        .limit(200);
      if (err) throw err;
      return rows;
    },
  });
  async function setStatus(id: string, status: string) {
    const { error: err } = await supabase.from("appointments").update({ status }).eq("id", id);
    if (err) return void toast.error(err.code === "23505" ? "Another active appointment already holds this time." : "That could not be changed.");
    toast.success("Status updated");
    void queryClient.invalidateQueries({ queryKey: ["admin"] });
  }
  return (
    <Panel title="Appointment monitoring">
      {isLoading ? <Loading /> : error ? <ErrorNote error={error} /> : data.length === 0 ? <Empty title="No appointments yet" /> : (
        <ul className="divide-y">
          {data.map((a) => (
            <li key={a.id} className="grid gap-2 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
              <div className="min-w-0">
                <p className="truncate font-medium">{a.patient_name} → {a.doctor_profiles?.full_name}</p>
                <p className="text-sm text-muted-foreground">{fmtDateTime(a.starts_at)} · {a.consultation_type === "telehealth" ? "Telehealth" : "In person"}{a.is_demo ? " · sample doctor" : ""}</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={a.status} />
                <Select value={a.status} onValueChange={(v) => void setStatus(a.id, v)}>
                  <SelectTrigger className="h-9 w-44 rounded-full" aria-label={`Change status for ${a.patient_name}`}><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.entries(STATUS_LABEL).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function AiTab() {
  const { data, isLoading, error } = useStats();
  if (isLoading) return <Loading />;
  if (error || !data) return <ErrorNote error={error} />;
  const u = data.assessments_by_urgency;
  return (
    <>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat label="AI messages, all time" value={data.chat_messages} icon={Bot} />
        <Stat label="AI messages, last 7 days" value={data.chat_messages_7d} icon={Activity} />
        <Stat label="Emergency flags, last 7 days" value={data.emergency_flags_7d} icon={Siren} tone={data.emergency_flags_7d ? "danger" : undefined} />
        <Stat label="Injury assessments" value={data.assessments} icon={ClipboardList} />
      </div>
      <Panel title="Assessments by urgency">
        <dl className="grid grid-cols-3 gap-3 text-center">
          {[["Non-urgent", u["non_urgent"] ?? 0], ["Urgent", u["urgent"] ?? 0], ["Emergency", u["emergency"] ?? 0]].map(([k, v]) => (
            <div key={String(k)} className="rounded-2xl border p-4"><dd className="font-display text-2xl font-semibold">{v}</dd><dt className="text-sm text-muted-foreground">{k}</dt></div>
          ))}
        </dl>
      </Panel>
      <Panel title="AI service">
        <ul className="space-y-2 text-sm text-muted-foreground">
          <li>The assistant and photo checks run on a general-purpose AI model. It is not a clinically validated medical model.</li>
          <li>A fixed safety screen answers red-flag messages itself, without calling the AI.</li>
          <li>These figures are counts only. Admins cannot read users' conversations, photos or assessments.</li>
        </ul>
      </Panel>
    </>
  );
}

function AuditTab() {
  const { data = [], isLoading, error } = useQuery({
    queryKey: ["admin", "audit"],
    queryFn: async () => {
      const { data: rows, error: err } = await supabase.from("audit_logs").select("id,action,details,created_at").order("created_at", { ascending: false }).limit(200);
      if (err) throw err;
      return rows;
    },
  });
  return (
    <Panel title="Audit log">
      {isLoading ? <Loading /> : error ? <ErrorNote error={error} /> : data.length === 0 ? <Empty title="Nothing logged yet" hint="Appointment, verification, hospital, role and settings changes are recorded here." /> : (
        <ul className="divide-y text-sm">
          {data.map((l) => (
            <li key={l.id} className="grid gap-1 py-2.5 sm:grid-cols-[11rem_12rem_minmax(0,1fr)]">
              <span className="text-muted-foreground">{fmtDateTime(l.created_at)}</span>
              <span className="font-mono text-xs font-medium sm:pt-0.5">{l.action}</span>
              <span className="min-w-0 break-words">{l.details}</span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function SettingsTab() {
  const queryClient = useQueryClient();
  const { data = [], isLoading, error } = useQuery({
    queryKey: ["admin", "settings"],
    queryFn: async () => {
      const { data: rows, error: err } = await supabase.from("system_settings").select("key,value,description").order("key");
      if (err) throw err;
      return rows;
    },
  });
  const [values, setValues] = useState<Record<string, string>>({});
  useEffect(() => setValues(Object.fromEntries(data.map((s) => [s.key, s.value]))), [data]);

  async function save(key: string, value: string) {
    const v = value.trim();
    if (key === "emergency_number" && !/^[0-9+\- ]{2,15}$/.test(v)) return void toast.error("Enter a valid emergency phone number");
    if (key === "demo_mode" && v !== "true" && v !== "false") return void toast.error("Demo mode must be true or false");
    const { error: err } = await supabase.from("system_settings").update({ value: v }).eq("key", key);
    if (err) return void toast.error("That setting could not be saved.");
    toast.success("Setting saved");
    void queryClient.invalidateQueries({ queryKey: ["admin", "settings"] });
    void queryClient.invalidateQueries({ queryKey: ["settings"] });
    void queryClient.invalidateQueries({ queryKey: ["hospitals"] });
    void queryClient.invalidateQueries({ queryKey: ["doctors"] });
  }

  return (
    <Panel title="System settings">
      {isLoading ? <Loading /> : error ? <ErrorNote error={error} /> : (
        <ul className="space-y-4">
          {data.map((s) => (
            <li key={s.key} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_12rem_auto] sm:items-end">
              <div className="min-w-0">
                <Label htmlFor={`set-${s.key}`} className="font-mono text-xs">{s.key}</Label>
                <p className="text-sm text-muted-foreground">
                  {s.description}
                  {s.key === "emergency_number" && " This is the emergency configuration used on every page."}
                  {s.key === "demo_mode" && " Set to false to hide all sample hospitals and doctors."}
                </p>
              </div>
              <Input id={`set-${s.key}`} className="h-11 rounded-xl" value={values[s.key] ?? ""} onChange={(e) => setValues((v) => ({ ...v, [s.key]: e.target.value }))} />
              <Button variant="outline" className="h-11" disabled={(values[s.key] ?? "") === s.value} onClick={() => void save(s.key, values[s.key] ?? "")}>Save</Button>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
