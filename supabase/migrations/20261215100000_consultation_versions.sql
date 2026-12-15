-- The version goes up by one at each change. The API uses it as the ETag.
-- A change that starts from an old version is refused, so it cannot
-- overwrite a newer change.
alter table public.consultations
  add column version integer not null default 1;

create function private.increment_consultation_version()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Clients cannot set the version. The trigger always sets it.
  new.version := old.version + 1;
  return new;
end;
$$;

revoke execute on function private.increment_consultation_version() from public;

create trigger increment_consultation_version
before update on public.consultations
for each row execute function private.increment_consultation_version();
