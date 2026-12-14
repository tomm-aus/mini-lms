-- One call for all the dashboard totals, instead of one call for each.
-- Runs as the caller, so RLS still applies. The filter matters for someone who
-- can read every row, because their totals should only count their own.
create function public.my_consultation_stats()
returns table (upcoming bigint, overdue bigint, completed bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    count(*) filter (where status = 'scheduled' and scheduled_at >= now()),
    count(*) filter (where status = 'scheduled' and scheduled_at < now()),
    count(*) filter (where status = 'completed')
  from public.consultations
  where student_id = (select auth.uid());
$$;

revoke execute on function public.my_consultation_stats() from public, anon;
grant execute on function public.my_consultation_stats() to authenticated;
