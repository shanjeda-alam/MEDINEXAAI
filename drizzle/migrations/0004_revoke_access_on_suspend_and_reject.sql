-- 1. Suspension removes role-based access everywhere has_role() is used.
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.profiles p on p.id = ur.user_id
    where ur.user_id = _user_id and ur.role = _role and p.is_active
  )
$$;

-- 2. Pre-approvals remember their issuer and are honoured only while the issuer is still an admin.
alter table public.role_grants add column granted_by uuid;
comment on column public.role_grants.granted_by is 'Admin who created this pre-approval; it is applied at sign-up only while this user is still an active admin.';

update public.role_grants
set granted_by = (
  select ur.user_id from public.user_roles ur
  join public.profiles p on p.id = ur.user_id
  where ur.role = 'admin' and p.is_active
  order by p.created_at limit 1
)
where granted_by is null;

create or replace function public.apply_role_grant() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.email := lower(trim(new.email));
  if auth.uid() is not null then
    new.granted_by := auth.uid();
  end if;
  insert into public.user_roles (user_id, role)
    select p.id, new.role from public.profiles p where p.email = new.email
  on conflict do nothing;
  return new;
end $$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, phone)
  values (new.id, lower(new.email), coalesce(new.raw_user_meta_data->>'full_name', ''), new.raw_user_meta_data->>'phone')
  on conflict (id) do nothing;
  insert into public.user_roles (user_id, role) values (new.id, 'user') on conflict do nothing;
  insert into public.user_roles (user_id, role)
    select new.id, g.role from public.role_grants g
    where g.email = lower(new.email)
      and g.granted_by is not null
      and public.has_role(g.granted_by, 'admin')
  on conflict do nothing;
  return new;
end $$;

-- 3. Doctors reach their appointments only while their profile is approved.
alter policy "appointments_select" on public.appointments
  using (
    patient_id = (select auth.uid())
    or doctor_id in (select id from public.doctor_profiles where user_id = (select auth.uid()) and verification_status = 'approved')
    or (select public.has_role((select auth.uid()), 'admin'))
  );

alter policy "appointments_update" on public.appointments
  using (
    patient_id = (select auth.uid())
    or doctor_id in (select id from public.doctor_profiles where user_id = (select auth.uid()) and verification_status = 'approved')
    or (select public.has_role((select auth.uid()), 'admin'))
  )
  with check (
    patient_id = (select auth.uid())
    or doctor_id in (select id from public.doctor_profiles where user_id = (select auth.uid()) and verification_status = 'approved')
    or (select public.has_role((select auth.uid()), 'admin'))
  );

create or replace function public.guard_appointment_update() returns trigger
language plpgsql security definer set search_path = public as $$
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
  is_doc := exists (
    select 1 from public.doctor_profiles
    where id = old.doctor_id and user_id = auth.uid() and verification_status = 'approved'
  );
  if is_doc then
    if new.status <> old.status and new.status not in ('confirmed', 'rejected', 'reschedule_requested', 'cancelled', 'completed') then
      raise exception 'That status change is not allowed';
    end if;
  elsif old.patient_id = auth.uid() then
    new.notes := old.notes;
    if new.status <> old.status then
      if new.status not in ('cancelled', 'reschedule_requested') or old.status not in ('requested', 'confirmed', 'reschedule_requested') then
        raise exception 'You can only cancel or ask to reschedule this appointment';
      end if;
    end if;
  else
    raise exception 'You cannot change this appointment';
  end if;
  return new;
end $$;