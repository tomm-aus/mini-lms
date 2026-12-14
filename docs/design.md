# Mini-LMS: design

Status: approved. The in-app role editor is optional and built only if time allows (see the last section).

## Goal

Students sign up, book consultations, and manage their own. Admins see every consultation, read-only.
Graded on implementation, scalability, best practice, security, and consistency of choices.

**Non-goals:** tutors, availability, capacity, durations, notifications, password reset, hosted deployment. The role editor is optional.

**Stack:** Next.js 16 (App Router), TypeScript, Supabase (`supabase-js`, `@supabase/ssr`, Postgres), shadcn/ui, TanStack Query, Zod, Vitest.

## Architecture: backend-for-frontend (BFF)

```
Browser --(httpOnly cookie)--> Next.js --(publishable key + user's JWT)--> Supabase (RLS)
```

The browser only talks to Next.js. Next.js calls Supabase _as the logged-in user_, so RLS applies to every query.

| Approach                                           | Trade-off                                                                                     | Decision   |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------- | ---------- |
| Browser calls Supabase directly, RLS protects data | Supabase's default and least code; tokens readable by page JavaScript                         | Rejected   |
| BFF with publishable key and user's JWT            | Extra hop; Data API is still publicly reachable, so RLS is essential                          | **Chosen** |
| BFF with secret key                                | Direct access can be closed, but the server bypasses RLS: one missed check exposes everything | Rejected   |
| BFF with direct Postgres, Data API off             | Strongest isolation, but drops `supabase-js` for data (required by the brief)                 | Rejected   |

Hiding Supabase from the browser is not the security boundary. RLS is.

## Auth and sessions

- Route Handlers for signup, login and logout replace the starter's auth code.
- Supabase env vars have no `NEXT_PUBLIC_` prefix. The app never holds the secret key; only the seed script does.
- Cookies: `httpOnly`, `SameSite=Lax`, `Secure` in production. The proxy and server client share one cookie config.
- `proxy.ts` refreshes tokens and redirects logged-out page visits to login. It is not a security check, and it never redirects `/api/*`.
- Pages return a 404 to users without the permission, so they do not reveal what exists. The API returns a 403, because callers need the exact reason. A 403 page would also be reasonable, but Next.js support for it is still experimental.
- Every handler and protected page calls `getClaims()`. Never `getSession()`.
- After login, users land on the first area their permissions allow. A user with no permissions sees a "no access" message.

## RBAC

Code asks "can this user do X?", never "is this user an admin?".

| Approach                      | Trade-off                                                         | Decision                                  |
| ----------------------------- | ----------------------------------------------------------------- | ----------------------------------------- |
| `user_metadata`               | Users can edit it themselves                                      | Rejected: unsafe                          |
| JWT claim via token hook      | No lookup, but role changes wait for token refresh                | Revisit if profiling shows lookups matter |
| Single `role` column          | Simplest, but each new role means editing checks everywhere       | Rejected                                  |
| Permission map in TypeScript  | RLS can't see it, so rules live in two places                     | Rejected                                  |
| Permission tables in Postgres | More tables and a lookup, but one source of truth for API and RLS | **Chosen**                                |

| Permission                 | Allows                            | student | admin |
| -------------------------- | --------------------------------- | ------- | ----- |
| `consultations.manage_own` | Book and manage own consultations | yes     |       |
| `consultations.read_all`   | View every consultation           |         | yes   |

A user can hold several roles. New signups get `student` from a database trigger, which ignores any role supplied at signup.

New roles are added by migration and assigned by SQL. The optional editor would remove that step.

**Access:** users have no direct access to the RBAC tables, not even to read, so self-promotion isn't possible through the API or the Data API.

**Permission lookup:** one `SECURITY DEFINER` function (it runs with its owner's rights) in a non-exposed `private` schema returns the current user's permissions. It needs those rights because users can't read the tables themselves. Policies use it directly; the API reaches it through a thin public wrapper. It takes no user ID, so nobody can look up someone else. Changes apply on the next request.

## Database

| Table              | Columns                                                                                     |
| ------------------ | ------------------------------------------------------------------------------------------- |
| `permissions`      | `key` PK, `description`. Changed only by migration                                          |
| `roles`            | `key` PK, `name`                                                                            |
| `role_permissions` | PK (`role_key` → roles (cascade), `permission_key` → permissions)                           |
| `user_roles`       | PK (`user_id` → `auth.users` (cascade), `role_key` → roles (restrict)); index on `role_key` |

**`consultations`**

| Column                         | Rules                                                          |
| ------------------------------ | -------------------------------------------------------------- |
| `id`                           | uuid PK, generated                                             |
| `student_id`                   | uuid → `auth.users` (restrict), not null, default `auth.uid()` |
| `first_name`, `last_name`      | text, not blank, max 100                                       |
| `reason`                       | text, not blank, max 1000                                      |
| `scheduled_at`                 | timestamptz, not null                                          |
| `status`                       | `scheduled` (default), `completed`, `cancelled`                |
| `completed_at`, `cancelled_at` | timestamptz, set by trigger                                    |
| `created_at`, `updated_at`     | timestamptz                                                    |

**Indexes:** `(student_id, scheduled_at, id)`; `(scheduled_at, id)`; unique `(student_id, scheduled_at)` where not cancelled, to stop duplicate submissions.

**RLS and grants**

Revoke everything from `anon` and `authenticated` first, then grant only the following. `anon` gets nothing.

| Table                                                    | Read                                          | Write                                                                                                       |
| -------------------------------------------------------- | --------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `consultations`                                          | own with `manage_own`, or any with `read_all` | own with `manage_own`. Insert: names, `reason`, `scheduled_at`. Update: `scheduled_at`, `status`. No delete |
| `permissions`, `roles`, `role_permissions`, `user_roles` | none                                          | none                                                                                                        |

RLS controls rows; column grants control fields. Policies wrap calls as `(select ...)`, so they run once per query, not per row.

**Consultation rules enforced by trigger** (so they hold even if our API is bypassed)

- `scheduled_at` must be in the future when set or changed. Not a `CHECK`, which would re-run on later updates and block completing a past booking.
- Allowed changes: `scheduled → completed`, `completed → scheduled`, `scheduled → cancelled`. Cancelled is final.
- Rescheduling requires status `scheduled`.
- Setting the current status again is a harmless no-op.
- Violations raise custom error codes, which the API maps to 400 or 409.

## API

| Route                                                                     | Needs        | Success |
| ------------------------------------------------------------------------- | ------------ | ------- |
| `POST /api/auth/signup`                                                   |              | 201     |
| `POST /api/auth/login`                                                    |              | 200     |
| `POST /api/auth/logout`                                                   |              | 204     |
| `GET /api/consultations`                                                  | `manage_own` | 200     |
| `GET /api/consultations/stats`                                            | `manage_own` | 200     |
| `POST /api/consultations`                                                 | `manage_own` | 201     |
| `PATCH /api/consultations/:id` (exactly one of `scheduledAt` or `status`) | `manage_own` | 200     |
| `GET /api/admin/consultations`                                            | `read_all`   | 200     |

- Error shape: `{ error: { code, message, fieldErrors? } }`
- 400 invalid, 401 not logged in, 403 missing permission or bad origin, 404 missing _or someone else's_, 409 state conflict or duplicate, 500 generic with details logged server-side only.
- "My consultations" always filters by `student_id`, because RLS lets `read_all` users see every row.
- All reads and writes go through the API: no Server Actions, and no data fetching in Server Components. Pages use TanStack Query for caching, loading and error states. Layouts only check the session and permissions, for redirects.
  Trade-off: data arrives one request after the page loads, in exchange for a single consistent path to it.

**Pagination:** cursor-based, 20 per page, max 100. Returns `{ data, nextCursor }`. Consultations sort by `(scheduled_at, id)`, latest first. The cursor is validated before use, and timestamps are passed through as strings because JavaScript dates lose Postgres's microseconds.
Trade-off: no page numbers or total, and a booking rescheduled mid-browse can move between pages.

The student list uses "Load more". The admin table uses Previous/Next, remembering the cursors of pages already visited.

**Admin search:** matches part of a name or reason through a generated `search_text` column. There is deliberately no trigram index. Under RLS, Postgres must check row access before running a text match, so it cannot use one. Measured on 300,000 rows: under 1 ms for a common word, about 130 ms when nothing matches. If that became too slow, the next step is a permission-checked `SECURITY DEFINER` search function, which could use the index. That moves the access check out of RLS for that one query, so it is not worth it yet.

**Form errors:** shown on submit, then cleared as each one is fixed, so nobody is told off while still typing. Each message sits by its field with an icon, so it never relies on colour alone, and focus moves to the first problem.

**Passwords:** at least 8 characters with a letter and a number. One list of rules drives both the signup schema and the live checklist. Supabase enforces the same rules, so calling it directly does not avoid them. Login only checks that a password was entered, so a later rule change would not lock anyone out.

**Validation:** shared Zod schemas. Client for feedback, server for enforcement, database as backstop.

**Protection**

- CSRF: data-changing routes reject a request whose `Origin` is missing or doesn't match our host. No GET changes data.
- Security headers, including `frame-ancestors 'none'` and `nosniff`.
- `Cache-Control: no-store` on private responses.
- Environment variables validated at startup.
- Explicit column selection.
- Logs carry a request ID and never names, emails or reasons: many students are likely minors.

## Dates and timezones

- `timestamptz` stores an exact UTC moment, so DST can't shift it.
- The API rejects datetimes without `Z` or an offset.
- The browser converts local input to UTC. Times display in the viewer's timezone, labelled, from a client component.
- Conversions use named zones (`Australia/Melbourne`), never fixed offsets.

## Pages

- `/login`, `/signup`
- `/dashboard`: booking form, own consultations, complete/incomplete, reschedule, cancel
- `/admin/consultations`: read-only paginated table with search
- Student and admin pages share one app and one header, because a user can hold both roles. Admin links sit apart on the right in a coloured "Admin" pill, shown only with the permission. This is for clarity, not security: the API and RLS check every request. A separate admin app was considered, but is too much overhead for one read-only page.

Each has loading, empty and error states, and works by keyboard.

## Code standards

```
src/
  app/                    pages and thin API routes
  components/ui/          shadcn
  features/consultations/ components, schemas, data functions
  features/auth/
  lib/                    supabase, auth, api (errors, parsing), dates
supabase/migrations/
tests/
```

- Guard clauses over nesting. `requireUser()` and `requirePermission()` throw typed errors; one wrapper turns them into responses.
- One component per file. Generated shadcn files are exempt.
- ESLint enforces nesting depth, no `else` after `return`, and one component per file.
- kebab-case files, PascalCase components, snake_case SQL, camelCase JSON.
- Comments explain why, not what. No workarounds: if something needs one, stop and discuss it.

## Migrations and seed

- All schema changes are SQL files in `supabase/migrations`, applied with `supabase db reset`. TypeScript types are generated from the schema.
- The seed script creates one admin and two students with future bookings. It refuses to run against a non-local URL. The README also gives the SQL to promote a user.

## Testing

1. **Access tests** against local Supabase, calling it directly as a user: no cross-student reads or edits, no forged `student_id`, admins read all and edit none.
2. **Role tests:** no self-promotion, no direct access to RBAC tables, role changes apply immediately.
3. **Trigger rules:** past dates, invalid status changes, completing a past booking.
4. **Dates:** either side of Melbourne's DST end (4 April 2027), and Brisbane, which has no DST.
5. **Handler checks:** 401, 403, 404, 409, bad origin.
6. **Zod unit tests**, a few.

UI is checked manually.

## CI

- **Local (Git hooks):** lint and format on commit; typecheck and unit tests on push.
- **Remote (GitHub Actions):** the same checks, build, database tests against local Supabase, and a check that generated types match the migrations.
- Dependabot for vulnerable packages.

## Assumptions

1. Anyone can sign up and becomes a student.
2. Names are the attending student's, stored per booking. The form starts with the account holder's name, kept in `user_metadata`. Users can edit that metadata, so it is used for display only, never for access.
3. Students mark their own bookings complete, at any time, as the brief describes.
4. Completed bookings must be marked incomplete before rescheduling or cancelling.
5. Overdue incomplete bookings can be rescheduled.
6. Admins can't change bookings, and only book for themselves if also given `student`.
7. Email confirmation is off locally.
8. Submission is a zip of a fresh clone, with the GitHub link in the README. There is no hosted version.
9. The booking form offers half-hour times from 7:00 am to 9:00 pm. This is a convenience, not a rule: the API accepts any future time.

## Login limits

Supabase Auth limits signup, login and session refresh by IP address. With a BFF it sees our server's IP, so all users share one allowance: by default, 150 logins and refreshes per 5 minutes. Other requests do not count, because the server verifies tokens itself.

Sessions refresh about hourly, so refreshes alone would reach the limit at about 1,800 active users. At a peak of 12,000 they would need about 1,000 per 5 minutes.

At a peak of 12,000 active users, with everyone logging in over 30 minutes, logins add about 2,000 per 5 minutes.

**Required before launch at this scale:**

1. Turn on Supabase's CAPTCHA for login and signup. Supabase checks it itself, so calling Supabase directly does not avoid it. Tested against the local Auth version: login and signup are refused without a CAPTCHA, while session refresh still works without one.
2. Raise the limit to at least 3,000 per 5 minutes. The CAPTCHA makes the extra password guesses this allows much harder to use. Supabase's docs say the limit can be changed but give no maximum, so confirm this with them first.
3. Limit login attempts per user IP at the hosting edge, so one attacker cannot use up the shared allowance. Set it high enough for a school sharing one IP.

The cost is a third-party CAPTCHA and some friction at login. It is not built here, because it needs an external account and would make the project harder to run.

**Rejected:**

- Forwarding user IPs to Supabase: its official method, but it needs a secret key that can bypass RLS. If that key leaked from the app, every student's data would be exposed.
- A separate service to hold that key: another critical dependency on the login path.
- Only raising the limit: it also gives more password guesses to anyone calling Supabase directly.
- Login from the browser: common and reasonable, but JavaScript could then read the tokens. Admins can see data about minors, so a stolen token should not work elsewhere.

## With more time

- Email confirmation and password reset.
- **Required before launch at scale:** CAPTCHA, a higher login limit, and edge rate limiting. See "Login limits" above.
- Rate limiting on booking routes, using a shared store or the hosting edge. An in-memory counter fails across several instances.
- Admin filters, browser tests, stricter script CSP, monitoring.

## Build order (~10h 45m)

|     | Step                                                               | Time |
| --- | ------------------------------------------------------------------ | ---- |
| 1   | Scaffold, local Supabase, git, lint rules, hooks                   | 75m  |
| 2   | Migrations: RBAC, consultations, RLS, triggers                     | 75m  |
| 3   | Access and trigger tests, seed                                     | 75m  |
| 4   | Auth routes, cookies, API guards, headers                          | 90m  |
| 5   | Consultation API                                                   | 60m  |
| 6   | GitHub Actions                                                     | 30m  |
| 7   | Dashboard, booking, reschedule, cancel, complete                   | 2h   |
| 8   | Admin consultations page                                           | 45m  |
| 9   | README (with schema diagram) and fresh-clone test: **submittable** | 75m  |

Step-by-step detail is in `docs/plan.md`.

## Optional: role editor (~2h 30m)

Only after step 9. Admins create roles from existing permissions and assign them to users. New permissions still need a migration, because each needs code and a policy.

It adds a `roles.manage` permission, a `profiles` table (so admins can find users by email without exposing `auth.users`), and `/admin/roles` and `/admin/users` with matching APIs.

Safety rules, enforced in the database:

- `student` and `admin` can't be edited or deleted.
- `roles.manage` belongs only to `admin`. Anyone else holding it could promote themselves.
- The last admin can't be removed, checked under a lock so simultaneous removals can't leave zero.
- A role still assigned to anyone can't be deleted.
- Multi-row saves go through a Postgres function, so they fully succeed or fully fail.
