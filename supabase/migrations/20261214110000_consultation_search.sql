-- One column to search, so "ada nguyen" matches across first and last name.
-- No trigram index: under RLS, Postgres must check row access before running
-- a text match, so it could not use one. It would only slow down writes.
alter table public.consultations
  add column search_text text not null
  generated always as (first_name || ' ' || last_name || ' ' || reason) stored;
