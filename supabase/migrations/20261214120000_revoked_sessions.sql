-- A token stays valid for up to an hour after logout, because it is checked by
-- its signature alone. Requiring its session to still exist ends access at once.
-- RLS and the API both use this lookup, so it covers direct calls too.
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
    and exists (
      select 1
      from auth.sessions s
      where s.id = (select (auth.jwt() ->> 'session_id')::uuid)
        and s.user_id = ur.user_id
    );
$$;
