# Mini-LMS Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (or superpowers:subagent-driven-development) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A consultation-booking app for students, with a read-only admin view of every booking.

**Architecture:** The browser talks only to Next.js, which calls Supabase as the logged-in user. Postgres (RLS, grants, triggers) is the security boundary; the API adds clear errors and early checks.

**Tech Stack:** Next.js 16, TypeScript, Supabase, Zod, TanStack Query, react-hook-form, shadcn/ui, Vitest.

**Spec:** `docs/design.md`

## Global Constraints

- No Server Actions and no data fetching in Server Components: all data goes through the API. No `NEXT_PUBLIC_` Supabase variables. The app never reads the secret key.
- Never `getSession()` on the server; use `getClaims()`.
- Guard clauses, max nesting depth 2, no `else` after `return`, one component per file (except `components/ui`).
- kebab-case files, PascalCase components, snake_case SQL, camelCase JSON.
- Comments explain why. No workarounds: stop and discuss.
- Every API error is `{ error: { code, message, fieldErrors? } }`.
- Never log names, emails or reasons.
- **After each task: stop, explain what was built and why, and answer questions before continuing.**

## Review Focus

1. Double-clicking Book: one booking exists and the second request gets 409 (Task 5).
2. Session expires while a page is open: the next action sends the user to login, not a silent failure (Task 7).
3. Several bookings at the same time across a page boundary: none skipped or repeated (Task 5).
4. Tampered pagination cursor: 400, not 500 (Task 5).
5. Names such as `O'Brien` and `李` are kept; whitespace-only names are rejected (Task 5).

---

### Task 1: Scaffold and tooling

**Files:** starter output moved under `src/`; `supabase/config.toml`, `eslint.config.mjs`, `vitest.config.ts`, `.husky/*`, `scripts/write-env.ts`, `.env.example`

**Produces:** npm scripts `dev`, `build`, `lint`, `format`, `format:check`, `typecheck`, `test:unit`, `test:db`, `test:api`, `db:reset`, `db:types`, `env:local`

- [ ] Run `create-next-app --example with-supabase` in this folder, keeping `docs/`. Confirm `next` is v16.
- [ ] Read the starter's proxy, cache config, auth pages and redirect parameters. Report anything surprising.
- [ ] Move code under `src/`. Delete tutorial content, password reset, and all browser-side Supabase code.
- [ ] Add `supabase` as a dev dependency and run `supabase init`. In `config.toml`: `minimum_password_length = 8`, email confirmations off.
- [ ] `env:local` writes `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` to `.env.local` from `supabase status`. It must not write the secret key.
- [ ] ESLint: `max-depth: 2`, `no-else-return`, `no-nested-ternary`, `react/no-multi-comp` (off for `components/ui`). Add Prettier.
- [ ] Husky: lint-staged on commit; `typecheck` and `test:unit` on push.
- [ ] Verify: `supabase start`, `lint`, `typecheck` and `build` all succeed. Commit.

### Task 2: Database

**Files:** `supabase/migrations/*_rbac.sql`, `*_consultations.sql`; `src/lib/supabase/database.types.ts` (generated); `tests/db/helpers.ts`, `tests/db/schema.test.ts`

**Produces:**

- `private.current_permissions() returns setof text`: security definer, stable, `search_path = ''`
- `private.has_permission(text) returns boolean`
- `public.my_permissions() returns setof text`: the API's wrapper
- Tables and grants exactly as in the spec
- Error codes: `LMS01` date in the past, `LMS02` change not allowed

- [ ] Write a failing smoke test: a new user signs up and `my_permissions()` returns exactly `['consultations.manage_own']`.
- [ ] RBAC migration: four tables with RLS on, no policies, and no grants to `anon` or `authenticated`; the two roles and two permissions; signup trigger assigning `student`; the functions above. Grant `service_role` only what seeding needs on `user_roles`.
- [ ] Consultations migration: table, three indexes, revoke then column grants, select/insert/update policies, and one `before insert or update` trigger for the date, status and timestamp rules.
- [ ] Run `db:reset`, `db:types` and the smoke test: pass. Commit.

### Task 3: Access tests and seed

**Files:** `tests/db/consultation-access.test.ts`, `tests/db/consultation-rules.test.ts`, `tests/db/rbac.test.ts`, `scripts/seed.ts`

Tests call Supabase directly as each user, as an attacker would. Users get unique emails per run.

- [ ] Access: B can't read or update A's booking; A can't insert with B's `student_id`, change `created_at`, or delete; admin reads A's and B's, but updating changes zero rows; a logged-out client is refused.
- [ ] RBAC: reading or inserting into `user_roles` as a student is refused; signup metadata `{ role: 'admin' }` still gives only `student`; granting `admin` changes `my_permissions()` without a new login.
- [ ] Rules: past insert → `LMS01`; reschedule to past → `LMS01`; completed → scheduled works and clears `completed_at`; completed → cancelled → `LMS02`; any change to a cancelled booking → `LMS02`; duplicate time → `23505`; the same time after cancelling works.
- [ ] Completing a past booking: book 1.5s ahead, wait 2s, complete it: succeeds.
- [ ] Break check: temporarily remove the select policy's ownership condition and confirm a test fails, then restore it.
- [ ] Seed: refuse any non-local URL. Create one admin and two students, and book as the students through the normal path. Read the secret key from `supabase status`, never from a file. Commit.

### Task 4: Auth and API foundation

**Files:** `src/lib/env.ts`, `src/instrumentation.ts`, `src/proxy.ts`, `src/lib/supabase/{server,proxy,cookie-options}.ts`, `src/lib/api/{api-error,api-route,parse-json}.ts`, `src/lib/auth/guards.ts`, `src/features/auth/**`, `src/app/api/auth/{signup,login,logout}/route.ts`, `src/app/(auth)/{login,signup}/page.tsx`, `next.config.ts`, `tests/api/auth.test.ts`

**Produces:**

- `class ApiError extends Error { status; code; fieldErrors? }`
- `apiRoute(handler)`: request ID, origin check on non-GET, error mapping, `no-store`
- `parseJson<T>(request, schema: ZodType<T>): Promise<T>`
- `type Permission = 'consultations.manage_own' | 'consultations.read_all'`
- `getCurrentUser(): Promise<CurrentUser | null>` where `CurrentUser = { id: string; email: string; permissions: Permission[] }`
- `requireUser(): Promise<{ supabase; user: CurrentUser }>`, `requirePermission(p: Permission)`: same return; throw 401 and 403

API tests call the running app over HTTP, so nothing is mocked.

- [ ] Failing tests: signup → 201; wrong password and unknown email → identical 401; missing or foreign `Origin` → 403; malformed JSON → 400; password of 7 characters → 400 with `fieldErrors.password`; session cookie is `HttpOnly` and `SameSite=Lax`; logout → 204 and clears it.
- [ ] Implement the files above. The proxy redirects pages only, never `/api/*`, and applies the cache headers `@supabase/ssr` supplies.
- [ ] Headers in `next.config.ts`: `frame-ancestors 'none'`, `nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`.
- [ ] Tests pass. Search the built browser files for the Supabase URL and key: no matches. Commit.

### Task 5: Consultation API

**Files:** `src/features/consultations/{schemas,types}.ts`, `src/features/consultations/server/{consultations,cursor,map-error}.ts`, `src/app/api/consultations/route.ts`, `src/app/api/consultations/[id]/route.ts`, `src/app/api/admin/consultations/route.ts`, `tests/unit/{schemas,cursor}.test.ts`, `tests/api/consultations.test.ts`

**Produces:**

- `Consultation = { id, firstName, lastName, reason, scheduledAt, status, completedAt, cancelledAt, createdAt }`
- `createConsultationSchema`, `updateConsultationSchema` (strict union: `{ scheduledAt }` or `{ status }`), `listQuerySchema` (`limit` 1–100, default 20; optional `cursor`)
- `listConsultations(supabase, { studentId?, limit, cursor? }): Promise<{ data: Consultation[]; nextCursor: string | null }>`
- `createConsultation(supabase, input)`, `updateConsultation(supabase, id, input)`
- `encodeCursor`, `decodeCursor` for `{ scheduledAt: string; id: string }`

- [ ] Failing unit tests: datetime without an offset rejected; both or neither PATCH field rejected; `O'Brien` and `李` kept; `'   '` rejected; cursor round-trips `2026-12-20T01:00:00.123456+00:00` exactly; tampered cursor throws a 400 `ApiError`.
- [ ] Failing API tests: 401 logged out; 403 for a student on the admin route and an admin on the student route; book → 201; another student's ID and a malformed ID → 404; past date → 400; cancelled then rescheduled → 409; two identical bookings sent together → one 201 and one 409; tampered cursor → 400.
- [ ] Failing pagination test: five bookings at one time across students, `limit=2`, every page followed: each appears exactly once.
- [ ] Failing test: a user holding both roles sees only their own rows on `/api/consultations`.
- [ ] Implement. Map `LMS01` → 400, `LMS02` and `23505` → 409, no row → 404, anything else → 500. Tests pass. Commit.

### Task 6: Remote CI

**Files:** `.github/workflows/ci.yml`, `.github/dependabot.yml`

- [ ] Two jobs: `quality` (lint, format check, typecheck, unit tests) and `integration` (start Supabase, reset, types-drift check, database tests, build, start app, API tests).
- [ ] Read-only workflow permissions and no stored secrets: keys come from local Supabase.
- [ ] Ask Tom for the repo name and visibility before creating or pushing anything.
- [ ] Verify a green run on GitHub.

### Task 7: Student dashboard

**Files:** `src/lib/dates.ts`, `src/lib/api/client.ts`, `src/components/{local-date-time,app-header,pagination-links}.tsx`, `src/features/consultations/components/{booking-form,consultation-list,consultation-card,status-badge,completion-toggle,reschedule-dialog,cancel-dialog,empty-state}.tsx`, `src/app/(app)/dashboard/{page,loading,error}.tsx`, `src/app/page.tsx`, `tests/unit/{dates,client}.test.ts`

**Produces:**

- `localInputToUtc(value: string, timeZone: string): string | null` (null if that local time doesn't exist)
- `formatInstant(iso: string, timeZone: string): string` (includes the zone label)
- `apiFetch<T>(path, init?): Promise<T>`, throwing `ApiClientError`; 401 redirects to `/login`

- [ ] Failing date tests for 9:00am: Melbourne `2027-04-03` → `2027-04-02T22:00:00.000Z`, `2027-04-05` → `2027-04-04T23:00:00.000Z`; Brisbane `2027-04-03` → `2027-04-02T23:00:00.000Z`, `2027-04-05` → `2027-04-04T23:00:00.000Z`; Melbourne `2027-10-03T02:30` → null.
- [ ] Failing client test: a 401 response triggers the login redirect.
- [ ] Implement with `@date-fns/tz`. Build the UI; fetch with TanStack Query and invalidate the list after each mutation; disable buttons while saving.
- [ ] The home page sends users to `/dashboard`, `/admin/consultations`, or a "no access" message by permission.
- [ ] Manual check: book, complete, undo, reschedule, cancel, empty state, server errors, keyboard only. Commit.

### Task 8: Admin page

**Files:** `src/features/consultations/components/admin-consultations-table.tsx`, `src/app/(app)/admin/consultations/{page,loading,error}.tsx`

**Consumes:** `GET /api/admin/consultations`, `LocalDateTime`, `PaginationLinks`

- [ ] Read-only table with Next and "Back to first" links. Users without permission are redirected to `/`.
- [ ] Manual check with more than 20 bookings, and as a student. Commit.

### Task 9: README and submission check

**Files:** `README.md`

- [ ] Setup, demo logins, promote-user SQL, schema diagram (Mermaid), implementation summary, decisions and trade-offs, RLS and BFF reasoning, assumptions, tests and CI, improvements, short AI-use note.
- [ ] Clone into a new folder and follow only the README. Fix anything missing.
- [ ] Put the GitHub link in the README and check it opens while logged out of GitHub (or that Contour has been invited).
- [ ] Run every check, then a review of the whole codebase.
- [ ] Make a second, untouched clone and zip that one, so `node_modules` and `.env.local` can't be included. Unzip it and check its contents.
- [ ] Tom rehearses the design decisions without notes, then uploads the zip.

### Optional: role editor

Not planned in detail. Write its own plan from the spec's last section if Task 9 finishes early.
