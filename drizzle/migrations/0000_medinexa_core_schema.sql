
-- ========== ROLES ==========
create type public.app_role as enum ('admin', 'doctor', 'user');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text not null default '',
  phone text,
  language text not null default 'en',
  is_active boolean not null default true,
  consent_ai_processing boolean not null default true,
  consent_save_history boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);

create table public.role_grants (
  email text primary key,
  role public.app_role not null,
  created_at timestamptz not null default now()
);

grant select, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
grant select, insert, delete on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
grant select, insert, delete on public.role_grants to authenticated;
grant all on public.role_grants to service_role;

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.role_grants enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create policy "profiles_select" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "profiles_update" on public.profiles for update to authenticated
  using (id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')))
  with check (id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

create policy "user_roles_select" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "user_roles_insert" on public.user_roles for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "user_roles_delete" on public.user_roles for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

create policy "role_grants_select" on public.role_grants for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));
create policy "role_grants_insert" on public.role_grants for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "role_grants_delete" on public.role_grants for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

create or replace function public.set_updated_at() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at := now(); return new; end $$;

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, phone)
  values (new.id, lower(new.email), coalesce(new.raw_user_meta_data->>'full_name', ''), new.raw_user_meta_data->>'phone')
  on conflict (id) do nothing;
  insert into public.user_roles (user_id, role) values (new.id, 'user') on conflict do nothing;
  insert into public.user_roles (user_id, role)
    select new.id, g.role from public.role_grants g where g.email = lower(new.email)
  on conflict do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.apply_role_grant() returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.email := lower(trim(new.email));
  insert into public.user_roles (user_id, role)
    select p.id, new.role from public.profiles p where p.email = new.email
  on conflict do nothing;
  return new;
end $$;
create trigger role_grants_apply before insert on public.role_grants
  for each row execute function public.apply_role_grant();

create or replace function public.guard_profile_update() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.has_role(auth.uid(), 'admin') then
    new.is_active := old.is_active;
    new.email := old.email;
  end if;
  new.id := old.id;
  new.updated_at := now();
  return new;
end $$;
create trigger profiles_guard before update on public.profiles
  for each row execute function public.guard_profile_update();

-- ========== DIRECTORY ==========
create table public.specialties (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text not null default ''
);

create table public.hospitals (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text not null,
  city text not null,
  latitude double precision not null,
  longitude double precision not null,
  phone text,
  facility_type text not null default 'government',
  departments text[] not null default '{}',
  emergency_services boolean not null default false,
  bed_count integer,
  is_active boolean not null default true,
  is_demo boolean not null default false,
  source text not null default 'Added by admin',
  last_verified timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint hospitals_type_chk check (facility_type in ('government', 'private'))
);

create table public.doctor_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references public.profiles(id) on delete set null,
  full_name text not null,
  specialty_id uuid references public.specialties(id) on delete set null,
  hospital_id uuid references public.hospitals(id) on delete set null,
  qualifications text not null default '',
  experience_years integer not null default 0,
  languages text[] not null default '{English,Bangla}',
  consultation_modes text[] not null default '{in_person,telehealth}',
  bio text not null default '',
  consultation_fee numeric,
  verification_status text not null default 'pending',
  is_demo boolean not null default false,
  photo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint doctor_status_chk check (verification_status in ('pending', 'approved', 'rejected'))
);
create index doctor_profiles_specialty_idx on public.doctor_profiles (specialty_id);
create index doctor_profiles_hospital_idx on public.doctor_profiles (hospital_id);
create index doctor_profiles_status_idx on public.doctor_profiles (verification_status);

create table public.doctor_verification_notes (
  doctor_id uuid primary key references public.doctor_profiles(id) on delete cascade,
  notes text not null default '',
  updated_at timestamptz not null default now()
);

create table public.doctor_availability (
  id uuid primary key default gen_random_uuid(),
  doctor_id uuid not null references public.doctor_profiles(id) on delete cascade,
  day_of_week smallint not null,
  start_time text not null,
  end_time text not null,
  constraint availability_dow_chk check (day_of_week between 0 and 6),
  constraint availability_time_chk check (start_time ~ '^[0-2][0-9]:[03]0$' and end_time ~ '^[0-2][0-9]:[03]0$' and start_time < end_time),
  unique (doctor_id, day_of_week, start_time)
);

grant select on public.specialties, public.hospitals, public.doctor_profiles, public.doctor_availability to anon;
grant select, insert, update, delete on public.specialties, public.hospitals, public.doctor_profiles, public.doctor_availability, public.doctor_verification_notes to authenticated;
grant all on public.specialties, public.hospitals, public.doctor_profiles, public.doctor_availability, public.doctor_verification_notes to service_role;

alter table public.specialties enable row level security;
alter table public.hospitals enable row level security;
alter table public.doctor_profiles enable row level security;
alter table public.doctor_availability enable row level security;
alter table public.doctor_verification_notes enable row level security;

create policy "specialties_anon_select" on public.specialties for select to anon using (true);
create policy "specialties_select" on public.specialties for select to authenticated using (true);
create policy "specialties_insert" on public.specialties for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "specialties_update" on public.specialties for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "specialties_delete" on public.specialties for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create policy "hospitals_anon_select" on public.hospitals for select to anon using (is_active);
create policy "hospitals_select" on public.hospitals for select to authenticated using (is_active or (select public.has_role((select auth.uid()), 'admin')));
create policy "hospitals_insert" on public.hospitals for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "hospitals_update" on public.hospitals for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "hospitals_delete" on public.hospitals for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create policy "doctors_anon_select" on public.doctor_profiles for select to anon using (verification_status = 'approved');
create policy "doctors_select" on public.doctor_profiles for select to authenticated
  using (verification_status = 'approved' or user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "doctors_insert" on public.doctor_profiles for insert to authenticated
  with check ((user_id = (select auth.uid()) and verification_status = 'pending' and not is_demo) or (select public.has_role((select auth.uid()), 'admin')));
create policy "doctors_update" on public.doctor_profiles for update to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')))
  with check (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "doctors_delete" on public.doctor_profiles for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create policy "availability_anon_select" on public.doctor_availability for select to anon using (true);
create policy "availability_select" on public.doctor_availability for select to authenticated using (true);
create policy "availability_insert" on public.doctor_availability for insert to authenticated
  with check (doctor_id in (select id from public.doctor_profiles where user_id = (select auth.uid())) or (select public.has_role((select auth.uid()), 'admin')));
create policy "availability_update" on public.doctor_availability for update to authenticated
  using (doctor_id in (select id from public.doctor_profiles where user_id = (select auth.uid())) or (select public.has_role((select auth.uid()), 'admin')))
  with check (doctor_id in (select id from public.doctor_profiles where user_id = (select auth.uid())) or (select public.has_role((select auth.uid()), 'admin')));
create policy "availability_delete" on public.doctor_availability for delete to authenticated
  using (doctor_id in (select id from public.doctor_profiles where user_id = (select auth.uid())) or (select public.has_role((select auth.uid()), 'admin')));

create policy "vnotes_select" on public.doctor_verification_notes for select to authenticated
  using (doctor_id in (select id from public.doctor_profiles where user_id = (select auth.uid())) or (select public.has_role((select auth.uid()), 'admin')));
create policy "vnotes_insert" on public.doctor_verification_notes for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "vnotes_update" on public.doctor_verification_notes for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "vnotes_delete" on public.doctor_verification_notes for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create trigger hospitals_updated before update on public.hospitals for each row execute function public.set_updated_at();

-- ========== APPOINTMENTS ==========
create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles(id) on delete cascade,
  doctor_id uuid not null references public.doctor_profiles(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  consultation_type text not null default 'in_person',
  status text not null default 'requested',
  reason text not null default '',
  notes text,
  patient_name text not null default '',
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint appt_type_chk check (consultation_type in ('in_person', 'telehealth')),
  constraint appt_status_chk check (status in ('requested', 'confirmed', 'rejected', 'reschedule_requested', 'cancelled', 'completed')),
  constraint appt_reason_len check (char_length(reason) <= 1000)
);
create unique index appointments_no_double_booking on public.appointments (doctor_id, starts_at) where status in ('requested', 'confirmed');
create index appointments_patient_idx on public.appointments (patient_id, starts_at desc);
create index appointments_doctor_idx on public.appointments (doctor_id, starts_at desc);

grant select, insert, update on public.appointments to authenticated;
grant all on public.appointments to service_role;
alter table public.appointments enable row level security;

create policy "appointments_select" on public.appointments for select to authenticated
  using (patient_id = (select auth.uid())
    or doctor_id in (select id from public.doctor_profiles where user_id = (select auth.uid()))
    or (select public.has_role((select auth.uid()), 'admin')));
create policy "appointments_insert" on public.appointments for insert to authenticated
  with check (patient_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "appointments_update" on public.appointments for update to authenticated
  using (patient_id = (select auth.uid())
    or doctor_id in (select id from public.doctor_profiles where user_id = (select auth.uid()))
    or (select public.has_role((select auth.uid()), 'admin')))
  with check (patient_id = (select auth.uid())
    or doctor_id in (select id from public.doctor_profiles where user_id = (select auth.uid()))
    or (select public.has_role((select auth.uid()), 'admin')));

create or replace function public.validate_appointment_insert() returns trigger language plpgsql security definer set search_path = public as $$
declare
  d public.doctor_profiles%rowtype;
  p public.profiles%rowtype;
  local_ts timestamp;
  hhmm text;
  hhmm_end text;
begin
  if auth.uid() is not null and not public.has_role(auth.uid(), 'admin') then
    new.patient_id := auth.uid();
    new.status := 'requested';
    new.notes := null;
  end if;
  select * into d from public.doctor_profiles where id = new.doctor_id;
  if not found or d.verification_status <> 'approved' then
    raise exception 'This doctor is not available for booking';
  end if;
  select * into p from public.profiles where id = new.patient_id;
  if not found or not p.is_active then
    raise exception 'This account cannot book appointments';
  end if;
  if new.starts_at <= now() then
    raise exception 'Choose a time in the future';
  end if;
  if not (new.consultation_type = any (d.consultation_modes)) then
    raise exception 'This doctor does not offer that consultation type';
  end if;
  local_ts := new.starts_at at time zone 'Asia/Dhaka';
  if extract(second from local_ts) <> 0 or extract(minute from local_ts) not in (0, 30) then
    raise exception 'Appointments start on the hour or half hour';
  end if;
  hhmm := to_char(local_ts, 'HH24:MI');
  hhmm_end := to_char(local_ts + interval '30 minutes', 'HH24:MI');
  if not exists (
    select 1 from public.doctor_availability a
    where a.doctor_id = new.doctor_id
      and a.day_of_week = extract(dow from local_ts)::int
      and a.start_time <= hhmm and a.end_time >= hhmm_end
  ) then
    raise exception 'That time is outside the doctor''s consultation hours';
  end if;
  new.ends_at := new.starts_at + interval '30 minutes';
  new.patient_name := coalesce(nullif(p.full_name, ''), 'Patient');
  new.is_demo := d.is_demo;
  return new;
end $$;
create trigger appointments_validate_insert before insert on public.appointments
  for each row execute function public.validate_appointment_insert();

create or replace function public.guard_appointment_update() returns trigger language plpgsql security definer set search_path = public as $$
declare is_doc boolean;
begin
  new.updated_at := now();
  if auth.uid() is null or public.has_role(auth.uid(), 'admin') then
    return new;
  end if;
  new.patient_id := old.patient_id;
  new.doctor_id := old.doctor_id;
  new.starts_at := old.starts_at;
  new.ends_at := old.ends_at;
  new.consultation_type := old.consultation_type;
  new.patient_name := old.patient_name;
  new.is_demo := old.is_demo;
  new.reason := old.reason;
  new.created_at := old.created_at;
  is_doc := exists (select 1 from public.doctor_profiles where id = old.doctor_id and user_id = auth.uid());
  if is_doc then
    if new.status <> old.status and new.status not in ('confirmed', 'rejected', 'reschedule_requested', 'cancelled', 'completed') then
      raise exception 'That status change is not allowed';
    end if;
  else
    new.notes := old.notes;
    if new.status <> old.status then
      if new.status not in ('cancelled', 'reschedule_requested') or old.status not in ('requested', 'confirmed', 'reschedule_requested') then
        raise exception 'You can only cancel or ask to reschedule this appointment';
      end if;
    end if;
  end if;
  return new;
end $$;
create trigger appointments_guard_update before update on public.appointments
  for each row execute function public.guard_appointment_update();

create or replace function public.taken_slots(_doctor_id uuid, _from timestamptz, _to timestamptz)
returns setof timestamptz language sql stable security definer set search_path = public as $$
  select starts_at from public.appointments
  where doctor_id = _doctor_id and status in ('requested', 'confirmed') and starts_at >= _from and starts_at < _to
$$;
grant execute on function public.taken_slots(uuid, timestamptz, timestamptz) to anon, authenticated, service_role;

-- ========== PRIVATE HEALTH RECORDS ==========
create table public.assessments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  description text not null default '',
  image_path text,
  urgency text not null default 'non_urgent',
  summary text not null default '',
  observations text[] not null default '{}',
  cannot_determine text[] not null default '{}',
  next_steps text[] not null default '{}',
  first_aid text[] not null default '{}',
  warning_signs text[] not null default '{}',
  suggested_specialty text,
  model text not null default '',
  created_at timestamptz not null default now(),
  constraint assessments_urgency_chk check (urgency in ('emergency', 'urgent', 'non_urgent'))
);
create index assessments_user_idx on public.assessments (user_id, created_at desc);

create table public.chat_threads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null default 'New conversation',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index chat_threads_user_idx on public.chat_threads (user_id, updated_at desc);

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.chat_threads(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null,
  content text not null default '',
  image_path text,
  urgency text,
  created_at timestamptz not null default now(),
  constraint chat_role_chk check (role in ('user', 'assistant'))
);
create index chat_messages_thread_idx on public.chat_messages (thread_id, created_at);
create index chat_messages_user_idx on public.chat_messages (user_id);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  message text not null,
  type text not null default 'info',
  is_read boolean not null default false,
  link text,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);

create table public.saved_hospitals (
  user_id uuid not null references public.profiles(id) on delete cascade,
  hospital_id uuid not null references public.hospitals(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, hospital_id)
);
create index saved_hospitals_hospital_idx on public.saved_hospitals (hospital_id);

grant select, insert, delete on public.assessments to authenticated;
grant select, insert, update, delete on public.chat_threads to authenticated;
grant select, insert, delete on public.chat_messages to authenticated;
grant select, update, delete on public.notifications to authenticated;
grant select, insert, delete on public.saved_hospitals to authenticated;
grant all on public.assessments, public.chat_threads, public.chat_messages, public.notifications, public.saved_hospitals to service_role;

alter table public.assessments enable row level security;
alter table public.chat_threads enable row level security;
alter table public.chat_messages enable row level security;
alter table public.notifications enable row level security;
alter table public.saved_hospitals enable row level security;

create policy "assessments_select" on public.assessments for select to authenticated using (user_id = (select auth.uid()));
create policy "assessments_insert" on public.assessments for insert to authenticated with check (user_id = (select auth.uid()));
create policy "assessments_delete" on public.assessments for delete to authenticated using (user_id = (select auth.uid()));

create policy "threads_select" on public.chat_threads for select to authenticated using (user_id = (select auth.uid()));
create policy "threads_insert" on public.chat_threads for insert to authenticated with check (user_id = (select auth.uid()));
create policy "threads_update" on public.chat_threads for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "threads_delete" on public.chat_threads for delete to authenticated using (user_id = (select auth.uid()));

create policy "messages_select" on public.chat_messages for select to authenticated using (user_id = (select auth.uid()));
create policy "messages_insert" on public.chat_messages for insert to authenticated
  with check (user_id = (select auth.uid()) and thread_id in (select id from public.chat_threads where user_id = (select auth.uid())));
create policy "messages_delete" on public.chat_messages for delete to authenticated using (user_id = (select auth.uid()));

create policy "notifications_select" on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy "notifications_update" on public.notifications for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "notifications_delete" on public.notifications for delete to authenticated using (user_id = (select auth.uid()));

create policy "saved_select" on public.saved_hospitals for select to authenticated using (user_id = (select auth.uid()));
create policy "saved_insert" on public.saved_hospitals for insert to authenticated with check (user_id = (select auth.uid()));
create policy "saved_delete" on public.saved_hospitals for delete to authenticated using (user_id = (select auth.uid()));

create trigger chat_threads_updated before update on public.chat_threads for each row execute function public.set_updated_at();

-- ========== ADMIN: AUDIT, SETTINGS ==========
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  action text not null,
  details text not null default '',
  created_at timestamptz not null default now()
);
create index audit_logs_created_idx on public.audit_logs (created_at desc);

create table public.system_settings (
  key text primary key,
  value text not null default '',
  description text not null default '',
  updated_at timestamptz not null default now()
);

grant select on public.audit_logs to authenticated;
grant all on public.audit_logs to service_role;
grant select on public.system_settings to anon;
grant select, insert, update on public.system_settings to authenticated;
grant all on public.system_settings to service_role;

alter table public.audit_logs enable row level security;
alter table public.system_settings enable row level security;

create policy "audit_select" on public.audit_logs for select to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "settings_anon_select" on public.system_settings for select to anon using (true);
create policy "settings_select" on public.system_settings for select to authenticated using (true);
create policy "settings_insert" on public.system_settings for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "settings_update" on public.system_settings for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create trigger settings_updated before update on public.system_settings for each row execute function public.set_updated_at();

-- ========== SIDE EFFECTS: notifications, audit, doctor role ==========
create or replace function public.appointment_side_effects() returns trigger language plpgsql security definer set search_path = public as $$
declare doc_user uuid; doc_name text; when_txt text;
begin
  select user_id, full_name into doc_user, doc_name from public.doctor_profiles where id = new.doctor_id;
  when_txt := to_char(new.starts_at at time zone 'Asia/Dhaka', 'DD Mon YYYY, HH12:MI AM');
  if tg_op = 'INSERT' then
    if doc_user is not null then
      insert into public.notifications (user_id, title, message, type, link)
      values (doc_user, 'New appointment request', new.patient_name || ' requested ' || when_txt || '.', 'appointment', '/dashboard/doctor');
    end if;
    insert into public.notifications (user_id, title, message, type, link)
    values (new.patient_id, 'Appointment requested', 'Your request with ' || doc_name || ' for ' || when_txt || ' was sent.', 'appointment', '/dashboard');
    insert into public.audit_logs (actor_id, action, details) values (auth.uid(), 'appointment.requested', doc_name || ' · ' || when_txt);
  elsif new.status <> old.status then
    if auth.uid() is distinct from new.patient_id then
      insert into public.notifications (user_id, title, message, type, link)
      values (new.patient_id, 'Appointment ' || replace(new.status, '_', ' '), 'Your appointment with ' || doc_name || ' on ' || when_txt || ' is now ' || replace(new.status, '_', ' ') || '.', 'appointment', '/dashboard');
    elsif doc_user is not null then
      insert into public.notifications (user_id, title, message, type, link)
      values (doc_user, 'Appointment ' || replace(new.status, '_', ' '), new.patient_name || ' changed the ' || when_txt || ' appointment to ' || replace(new.status, '_', ' ') || '.', 'appointment', '/dashboard/doctor');
    end if;
    insert into public.audit_logs (actor_id, action, details) values (auth.uid(), 'appointment.' || new.status, doc_name || ' · ' || when_txt);
  end if;
  return new;
end $$;
create trigger appointments_side_effects after insert or update on public.appointments
  for each row execute function public.appointment_side_effects();

create or replace function public.guard_doctor_profile() returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if tg_op = 'UPDATE' and auth.uid() is not null and not public.has_role(auth.uid(), 'admin') then
    new.verification_status := old.verification_status;
    new.user_id := old.user_id;
    new.is_demo := old.is_demo;
  end if;
  return new;
end $$;
create trigger doctor_profiles_guard before insert or update on public.doctor_profiles
  for each row execute function public.guard_doctor_profile();

create or replace function public.doctor_verification_effects() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if new.user_id is not null then
      insert into public.audit_logs (actor_id, action, details) values (auth.uid(), 'doctor.applied', new.full_name);
    end if;
    return new;
  end if;
  if new.verification_status <> old.verification_status then
    if new.user_id is not null then
      if new.verification_status = 'approved' then
        insert into public.user_roles (user_id, role) values (new.user_id, 'doctor') on conflict do nothing;
      else
        delete from public.user_roles where user_id = new.user_id and role = 'doctor';
      end if;
      insert into public.notifications (user_id, title, message, type, link)
      values (new.user_id, 'Doctor verification ' || new.verification_status, 'Your doctor profile is now ' || new.verification_status || '.', 'system', '/dashboard/doctor');
    end if;
    insert into public.audit_logs (actor_id, action, details) values (auth.uid(), 'doctor.' || new.verification_status, new.full_name);
  end if;
  return new;
end $$;
create trigger doctor_profiles_effects after insert or update on public.doctor_profiles
  for each row execute function public.doctor_verification_effects();

create or replace function public.audit_admin_change() returns trigger language plpgsql security definer set search_path = public as $$
declare label text;
begin
  if tg_table_name = 'hospitals' then
    label := coalesce(new.name, old.name);
  elsif tg_table_name = 'system_settings' then
    label := new.key || ' = ' || new.value;
  elsif tg_table_name = 'profiles' then
    if new.is_active = old.is_active then return new; end if;
    label := coalesce(new.email, '') || case when new.is_active then ' activated' else ' suspended' end;
  elsif tg_table_name = 'user_roles' then
    label := coalesce(new.role, old.role)::text || ' · ' || coalesce((select email from public.profiles where id = coalesce(new.user_id, old.user_id)), '');
  end if;
  insert into public.audit_logs (actor_id, action, details) values (auth.uid(), tg_table_name || '.' || lower(tg_op), coalesce(label, ''));
  return coalesce(new, old);
end $$;
create trigger hospitals_audit after insert or update or delete on public.hospitals for each row execute function public.audit_admin_change();
create trigger settings_audit after insert or update on public.system_settings for each row execute function public.audit_admin_change();
create trigger profiles_audit after update on public.profiles for each row execute function public.audit_admin_change();
create trigger user_roles_audit after insert or delete on public.user_roles for each row execute function public.audit_admin_change();

create or replace function public.admin_stats() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(), 'admin') then
    raise exception 'Admins only';
  end if;
  return jsonb_build_object(
    'users', (select count(*) from public.profiles),
    'suspended_users', (select count(*) from public.profiles where not is_active),
    'doctors', (select count(*) from public.doctor_profiles where verification_status = 'approved'),
    'pending_doctors', (select count(*) from public.doctor_profiles where verification_status = 'pending'),
    'hospitals', (select count(*) from public.hospitals),
    'appointments', (select count(*) from public.appointments),
    'appointments_by_status', (select coalesce(jsonb_object_agg(status, n), '{}'::jsonb) from (select status, count(*) n from public.appointments group by status) s),
    'assessments', (select count(*) from public.assessments),
    'assessments_by_urgency', (select coalesce(jsonb_object_agg(urgency, n), '{}'::jsonb) from (select urgency, count(*) n from public.assessments group by urgency) s),
    'chat_messages', (select count(*) from public.chat_messages),
    'chat_messages_7d', (select count(*) from public.chat_messages where created_at > now() - interval '7 days'),
    'emergency_flags_7d', (select count(*) from public.chat_messages where urgency = 'emergency' and created_at > now() - interval '7 days')
  );
end $$;
revoke execute on function public.admin_stats() from public, anon;
grant execute on function public.admin_stats() to authenticated, service_role;

revoke execute on function public.handle_new_user(), public.apply_role_grant(), public.guard_profile_update(), public.validate_appointment_insert(), public.guard_appointment_update(), public.appointment_side_effects(), public.guard_doctor_profile(), public.doctor_verification_effects(), public.audit_admin_change() from public, anon, authenticated;

-- ========== SAMPLE DATA (from the original project, all marked demo) ==========
insert into public.system_settings (key, value, description) values
  ('demo_mode', 'true', 'Label sample directory records as demo data'),
  ('default_country', 'BD', 'Default country for the platform'),
  ('emergency_number', '999', 'Local emergency number shown across the app'),
  ('max_upload_size_mb', '5', 'Maximum injury photo size in MB'),
  ('appointment_slot_minutes', '30', 'Length of one appointment slot');

insert into public.specialties (name, description) values
  ('General Medicine', 'Primary care and internal medicine'),
  ('Cardiology', 'Heart and cardiovascular system'),
  ('Dermatology', 'Skin, hair, and nail conditions'),
  ('Orthopedics', 'Bones, joints, muscles, and ligaments'),
  ('Pediatrics', 'Medical care for infants, children, and adolescents'),
  ('Ophthalmology', 'Eye care and vision'),
  ('ENT', 'Ear, nose, and throat'),
  ('Neurology', 'Brain and nervous system disorders'),
  ('Obstetrics & Gynecology', 'Women''s health, pregnancy, and childbirth'),
  ('Psychiatry', 'Mental health and behavioral disorders'),
  ('Gastroenterology', 'Digestive system disorders'),
  ('Pulmonology', 'Lung and respiratory conditions'),
  ('Endocrinology', 'Hormonal and metabolic disorders'),
  ('Nephrology', 'Kidney conditions'),
  ('Oncology', 'Cancer diagnosis and treatment');

insert into public.hospitals (id, name, address, city, latitude, longitude, phone, facility_type, departments, emergency_services, bed_count, is_demo, source) values
  ('10000000-0000-0000-0000-000000000001', 'Dhaka Medical College Hospital', 'Secretariat Rd, Dhaka 1000', 'Dhaka', 23.7266, 90.3977, '+880-2-55165088', 'government', '{General Medicine,Emergency Medicine,Surgery}', true, 2600, true, 'Demo data'),
  ('10000000-0000-0000-0000-000000000002', 'Bangabandhu Sheikh Mujib Medical University', 'Shahbag, Dhaka 1000', 'Dhaka', 23.7393, 90.3961, '+880-2-9661064', 'government', '{General Medicine,Emergency Medicine,Surgery}', true, 1800, true, 'Demo data'),
  ('10000000-0000-0000-0000-000000000003', 'Sir Salimullah Medical College', 'Mitford Rd, Dhaka 1100', 'Dhaka', 23.7085, 90.3952, '+880-2-7319002', 'government', '{General Medicine,Emergency Medicine,Surgery}', true, 1500, true, 'Demo data'),
  ('10000000-0000-0000-0000-000000000004', 'National Institute of Cardiovascular Diseases', 'Sher-e-Bangla Nagar, Dhaka', 'Dhaka', 23.7643, 90.3756, '+880-2-9116061', 'government', '{General Medicine,Emergency Medicine,Surgery}', true, 450, true, 'Demo data'),
  ('10000000-0000-0000-0000-000000000005', 'Square Hospital', '18/F, BU Bhuiyan Rd, Dhaka 1205', 'Dhaka', 23.7523, 90.3875, '+880-2-8159457', 'private', '{General Medicine,Emergency Medicine,Surgery}', true, 400, true, 'Demo data'),
  ('10000000-0000-0000-0000-000000000006', 'United Hospital', 'Plot 15, Rd 71, Dhaka 1212', 'Dhaka', 23.7937, 90.4124, '+880-2-8431661', 'private', '{General Medicine,Emergency Medicine,Surgery}', true, 500, true, 'Demo data'),
  ('10000000-0000-0000-0000-000000000007', 'Evercare Hospital Dhaka', 'Plot 81, Block E, Dhaka 1229', 'Dhaka', 23.8120, 90.4230, '+880-2-8431661', 'private', '{General Medicine,Emergency Medicine,Surgery}', true, 425, true, 'Demo data'),
  ('10000000-0000-0000-0000-000000000008', 'Ibn Sina Hospital', 'House 48, Rd 9/A, Dhaka 1205', 'Dhaka', 23.7488, 90.3813, '+880-2-8431222', 'private', '{General Medicine,Emergency Medicine,Surgery}', true, 200, true, 'Demo data'),
  ('10000000-0000-0000-0000-000000000009', 'Labaid Specialized Hospital', 'House 1, Rd 4, Dhaka 1205', 'Dhaka', 23.7515, 90.3845, '+880-2-9612345', 'private', '{General Medicine,Emergency Medicine,Surgery}', true, 350, true, 'Demo data'),
  ('10000000-0000-0000-0000-000000000010', 'Chittagong Medical College Hospital', 'KB Fazlul Kader Rd, Chittagong', 'Chittagong', 22.3569, 91.8318, '+880-31-630868', 'government', '{General Medicine,Emergency Medicine,Surgery}', true, 2000, true, 'Demo data'),
  ('10000000-0000-0000-0000-000000000011', 'Parkview Hospital', 'Nasirabad, Chittagong', 'Chittagong', 22.3620, 91.8225, '+880-31-657890', 'private', '{General Medicine,Emergency Medicine,Surgery}', true, 150, true, 'Demo data'),
  ('10000000-0000-0000-0000-000000000012', 'Rajshahi Medical College Hospital', 'Medical Rd, Rajshahi', 'Rajshahi', 24.3714, 88.5900, '+880-721-772150', 'government', '{General Medicine,Emergency Medicine,Surgery}', true, 1200, true, 'Demo data'),
  ('10000000-0000-0000-0000-000000000013', 'Sylhet MAG Osmani Medical College Hospital', 'Medical College Rd, Sylhet', 'Sylhet', 24.8955, 91.8711, '+880-821-713667', 'government', '{General Medicine,Emergency Medicine,Surgery}', true, 1000, true, 'Demo data'),
  ('10000000-0000-0000-0000-000000000014', 'Khulna Medical College Hospital', 'KDA Avenue, Khulna', 'Khulna', 22.8456, 89.5403, '+880-41-720040', 'government', '{General Medicine,Emergency Medicine,Surgery}', true, 800, true, 'Demo data'),
  ('10000000-0000-0000-0000-000000000015', 'Popular Diagnostic Centre', 'House 16, Rd 2, Dhaka 1205', 'Dhaka', 23.7495, 90.3835, '+880-2-9143242', 'private', '{General Medicine,Specialist Care}', false, 100, true, 'Demo data');

insert into public.doctor_profiles (id, full_name, specialty_id, hospital_id, qualifications, experience_years, languages, bio, consultation_fee, verification_status, is_demo, photo_url) values
  ('20000000-0000-0000-0000-000000000001', 'Dr. Sarah Ahmed', (select id from public.specialties where name = 'General Medicine'), '10000000-0000-0000-0000-000000000001', 'MBBS, FCPS (Medicine)', 12, '{English,Bangla}', 'Experienced general physician with over 12 years of practice.', 800, 'approved', true, '/__l5e/assets-v1/PLACEHOLDER2'),
  ('20000000-0000-0000-0000-000000000002', 'Dr. Abdul Karim', (select id from public.specialties where name = 'Cardiology'), '10000000-0000-0000-0000-000000000002', 'MBBS, MD (Cardiology), FACC', 18, '{English,Bangla}', 'Leading cardiologist specializing in interventional cardiology.', 1500, 'approved', true, '/__l5e/assets-v1/a401feba-ba73-40ec-9b95-895ca1354281/doctor-1.jpg'),
  ('20000000-0000-0000-0000-000000000003', 'Dr. Fatima Begum', (select id from public.specialties where name = 'Dermatology'), '10000000-0000-0000-0000-000000000005', 'MBBS, DDV (Dermatology)', 8, '{English,Bangla,Hindi}', 'Dermatologist with expertise in cosmetic and clinical dermatology.', 1000, 'approved', true, null),
  ('20000000-0000-0000-0000-000000000004', 'Dr. Hassan Ali', (select id from public.specialties where name = 'Orthopedics'), '10000000-0000-0000-0000-000000000004', 'MBBS, MS (Orthopedics)', 15, '{English,Bangla}', 'Orthopedic surgeon specializing in joint replacement.', 1200, 'approved', true, null),
  ('20000000-0000-0000-0000-000000000005', 'Dr. Nusrat Jahan', (select id from public.specialties where name = 'Pediatrics'), '10000000-0000-0000-0000-000000000006', 'MBBS, DCH (Pediatrics)', 10, '{English,Bangla}', 'Caring pediatrician dedicated to child healthcare.', 700, 'approved', true, null),
  ('20000000-0000-0000-0000-000000000006', 'Dr. Mizanur Rahman', (select id from public.specialties where name = 'Neurology'), '10000000-0000-0000-0000-000000000007', 'MBBS, MD (Neurology)', 20, '{English,Bangla}', 'Expert neurologist with 20 years of experience.', 2000, 'approved', true, null);

insert into public.doctor_availability (doctor_id, day_of_week, start_time, end_time)
  select d.id, dow, '09:00', case when dow = 6 then '13:00' else '17:00' end
  from public.doctor_profiles d cross join generate_series(1, 6) dow;
