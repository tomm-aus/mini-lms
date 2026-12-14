create type public.consultation_status as enum ('scheduled', 'completed', 'cancelled');

create table public.consultations (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null default auth.uid() references auth.users (id) on delete restrict,
  first_name text not null
    constraint first_name_length check (char_length(btrim(first_name)) between 1 and 100),
  last_name text not null
    constraint last_name_length check (char_length(btrim(last_name)) between 1 and 100),
  reason text not null
    constraint reason_length check (char_length(btrim(reason)) between 1 and 1000),
  -- timestamptz stores an exact UTC moment, so DST changes cannot shift it.
  scheduled_at timestamptz not null,
  status public.consultation_status not null default 'scheduled',
  completed_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Each matches a list query: filter, then sort, with id breaking ties.
create index consultations_student_schedule_idx
  on public.consultations (student_id, scheduled_at desc, id desc);
create index consultations_schedule_idx
  on public.consultations (scheduled_at desc, id desc);

-- Stops double submissions. Cancelled slots can be booked again.
create unique index consultations_no_duplicate_booking
  on public.consultations (student_id, scheduled_at)
  where status <> 'cancelled';

alter table public.consultations enable row level security;

-- RLS decides which rows; these column grants decide which fields.
revoke all on public.consultations from anon, authenticated, service_role;
grant select on public.consultations to authenticated;
grant insert (first_name, last_name, reason, scheduled_at) on public.consultations to authenticated;
grant update (scheduled_at, status) on public.consultations to authenticated;

-- Wrapping calls in (select ...) runs them once per query, not once per row.
create policy "Read own or all consultations with permission"
on public.consultations for select to authenticated
using (
  (
    student_id = (select auth.uid())
    and (select private.has_permission('consultations.manage_own'))
  )
  or (select private.has_permission('consultations.read_all'))
);

create policy "Book own consultations"
on public.consultations for insert to authenticated
with check (
  student_id = (select auth.uid())
  and (select private.has_permission('consultations.manage_own'))
);

create policy "Update own consultations"
on public.consultations for update to authenticated
using (
  student_id = (select auth.uid())
  and (select private.has_permission('consultations.manage_own'))
)
with check (
  student_id = (select auth.uid())
  and (select private.has_permission('consultations.manage_own'))
);

-- Rules live here so they hold even if someone bypasses our API.
-- Error codes are mapped to HTTP responses by the API:
--   LMS01: the date is in the past
--   LMS02: the change is not allowed in the current status
create function private.enforce_consultation_rules()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  is_new constant boolean := tg_op = 'INSERT';
  is_rescheduled boolean := is_new;
begin
  if not is_new then
    is_rescheduled := new.scheduled_at is distinct from old.scheduled_at;
    new.updated_at := now();
  end if;

  -- Not a CHECK constraint: that would also run when completing a past booking.
  if is_rescheduled and new.scheduled_at <= now() then
    raise exception 'Consultation must be in the future' using errcode = 'LMS01';
  end if;

  if is_new then
    return new;
  end if;

  if is_rescheduled and (old.status <> 'scheduled' or new.status <> 'scheduled') then
    raise exception 'Only scheduled consultations can be rescheduled' using errcode = 'LMS02';
  end if;

  if new.status = old.status then
    return new;
  end if;

  if (old.status, new.status) not in (
    ('scheduled', 'completed'),
    ('completed', 'scheduled'),
    ('scheduled', 'cancelled')
  ) then
    raise exception 'Cannot change status from % to %', old.status, new.status
      using errcode = 'LMS02';
  end if;

  new.completed_at := case when new.status = 'completed' then now() end;
  new.cancelled_at := case when new.status = 'cancelled' then now() end;
  return new;
end;
$$;

revoke execute on function private.enforce_consultation_rules() from public;

create trigger enforce_consultation_rules
before insert or update on public.consultations
for each row execute function private.enforce_consultation_rules();
