-- Tells "your session has ended" apart from "you have no permissions", so the
-- API can ask the first person to log in again.
create function private.has_active_session()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from auth.sessions s
    where s.id = (select (auth.jwt() ->> 'session_id')::uuid)
      and s.user_id = (select auth.uid())
  );
$$;

revoke execute on function private.has_active_session() from public, anon;
grant execute on function private.has_active_session() to authenticated;

create or replace function private.current_permissions()
returns setof text
language sql
stable
security definer
set search_path = ''
as $$
  select distinct rp.permission_key
  from public.user_roles ur
  join public.role_permissions rp on rp.role_key = ur.role_key
  where ur.user_id = (select auth.uid())
    and (select private.has_active_session());
$$;

-- LMS03: the session has ended. Mapped to a 401 by the API.
create or replace function public.my_permissions()
returns setof text
language plpgsql
stable
set search_path = ''
as $$
begin
  if not private.has_active_session() then
    raise exception 'Session has ended' using errcode = 'LMS03';
  end if;
  return query select private.current_permissions();
end;
$$;
