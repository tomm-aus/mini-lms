-- These hold even for someone who calls Supabase directly.

-- Very late dates, including 'infinity', cannot be shown or used in a cursor.
alter table public.consultations
  add constraint scheduled_at_in_range
  check (scheduled_at < timestamptz '2100-01-01 00:00:00+00');

-- The old checks trimmed first, so padding with spaces got past the limit.
-- \S means at least one character that is not whitespace.
alter table public.consultations
  drop constraint first_name_length,
  drop constraint last_name_length,
  drop constraint reason_length,
  add constraint first_name_length
    check (char_length(first_name) <= 100 and first_name ~ '\S'),
  add constraint last_name_length
    check (char_length(last_name) <= 100 and last_name ~ '\S'),
  add constraint reason_length
    check (char_length(reason) <= 1000 and reason ~ '\S');
