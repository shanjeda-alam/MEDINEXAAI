create or replace function public.is_staff_email(_email text) returns boolean language sql immutable set search_path = public as $$
  select lower(split_part(coalesce(_email, ''), '@', 2)) = 'medinexa-ai.tech'
$$;
grant execute on function public.is_staff_email(text) to anon, authenticated, service_role;

create or replace function public.guard_doctor_profile() returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if tg_op = 'INSERT' and auth.uid() is not null and not public.has_role(auth.uid(), 'admin') then
    if not exists (select 1 from public.profiles p where p.id = auth.uid() and public.is_staff_email(p.email)) then
      raise exception 'Doctor accounts must use a @medinexa-ai.tech email address' using errcode = '42501';
    end if;
  end if;
  if tg_op = 'UPDATE' and auth.uid() is not null and not public.has_role(auth.uid(), 'admin') then
    new.verification_status := old.verification_status;
    new.user_id := old.user_id;
    new.is_demo := old.is_demo;
  end if;
  return new;
end $$;
revoke execute on function public.guard_doctor_profile() from public, anon, authenticated;