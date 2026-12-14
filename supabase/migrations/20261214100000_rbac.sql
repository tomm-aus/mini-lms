-- Role-based access control.
-- Code and policies check permissions, never role names, so adding a role
-- only means adding rows here.

create table public.roles (
  key text primary key,
  name text not null
);

create table public.permissions (
  key text primary key,
  description text not null
);

create table public.role_permissions (
  role_key text not null references public.roles (key) on delete cascade,
  permission_key text not null references public.permissions (key),
  primary key (role_key, permission_key)
);

create table public.user_roles (
  user_id uuid not null references auth.users (id) on delete cascade,
  role_key text not null references public.roles (key) on delete restrict,
  primary key (user_id, role_key)
);

create index user_roles_role_key_idx on public.user_roles (role_key);

-- RLS with no policies, plus no grants: users cannot read or change these
-- tables at all, so nobody can promote themselves.
alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.user_roles enable row level security;

revoke all on public.roles, public.permissions, public.role_permissions, public.user_roles
  from anon, authenticated, service_role;

-- Only the local seed script and tests use service_role, to assign roles.
grant select, insert, delete on public.user_roles to service_role;

insert into public.roles (key, name) values
  ('student', 'Student'),
  ('admin', 'Admin');

insert into public.permissions (key, description) values
  ('consultations.manage_own', 'Book and manage your own consultations'),
  ('consultations.read_all', 'View every consultation');

insert into public.role_permissions (role_key, permission_key) values
  ('student', 'consultations.manage_own'),
  ('admin', 'consultations.read_all');

-- Not exposed through the Data API, so these helpers cannot be called directly.
create schema private;
grant usage on schema private to authenticated;

-- Security definer because callers cannot read the RBAC tables themselves.
-- It takes no user id, so nobody can look up another person's permissions.
create function private.current_permissions()
returns setof text
language sql
stable
security definer
set search_path = ''
as $$
  select distinct rp.permission_key
  from public.user_roles ur
  join public.role_permissions rp on rp.role_key = ur.role_key
  where ur.user_id = (select auth.uid());
$$;

create function private.has_permission(requested_permission text)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1
    from private.current_permissions() as permission
    where permission = requested_permission
  );
$$;

-- The API's way in. Both it and RLS use the same lookup, so they cannot disagree.
create function public.my_permissions()
returns setof text
language sql
stable
set search_path = ''
as $$
  select private.current_permissions();
$$;

-- Postgres lets everyone execute new functions by default.
revoke execute on function
  private.current_permissions(),
  private.has_permission(text),
  public.my_permissions()
from public, anon;

grant execute on function
  private.current_permissions(),
  private.has_permission(text),
  public.my_permissions()
to authenticated;

-- Every new user is a student. Signup metadata is user-controlled, so it is
-- deliberately ignored here.
create function private.assign_default_role()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.user_roles (user_id, role_key) values (new.id, 'student');
  return new;
end;
$$;

revoke execute on function private.assign_default_role() from public;

create trigger assign_default_role
after insert on auth.users
for each row execute function private.assign_default_role();
