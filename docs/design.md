# Mini-LMS: design

## Goal

Students sign up, book consultations, and manage their own. Admins see every consultation, read-only.

**Non-goals:** tutors, availability, capacity, durations, notifications, password reset, hosted deployment, in-app role editor.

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
- Supabase env vars have no `NEXT_PUBLIC_` prefix. The app never holds the secret key. Only the auth gateway function, the seed script and the tests use it.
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

New roles are added by migration and assigned by SQL. An in-app role editor would remove that step (see the last section).

**Access:** users have no direct access to the RBAC tables, not even to read, so self-promotion isn't possible through the API or the Data API.

**Permission lookup:** one `SECURITY DEFINER` function (it runs with its owner's rights) in a non-exposed `private` schema returns the current user's permissions. It needs those rights because users can't read the tables themselves. Policies use it directly; the API reaches it through a thin public wrapper. It takes no user ID, so nobody can look up someone else. Changes apply on the next request. It also checks that the token's session still exists, so logging out ends access at once instead of when the token expires. Supabase documents this check. The cost is one more indexed lookup, and a dependency on its `auth.sessions` table. If session time limits are turned on later, they need an extra check, because timed-out rows are not removed at once.

## Database

| Table              | Columns                                                                                     |
| ------------------ | ------------------------------------------------------------------------------------------- |
| `permissions`      | `key` PK, `description`. Changed only by migration                                          |
| `roles`            | `key` PK, `name`                                                                            |
| `role_permissions` | PK (`role_key` → roles (cascade), `permission_key` → permissions)                           |
| `user_roles`       | PK (`user_id` → `auth.users` (cascade), `role_key` → roles (restrict)); index on `role_key` |

**`consultations`**

| Column                         | Rules                                                           |
| ------------------------------ | --------------------------------------------------------------- |
| `id`                           | uuid PK, generated                                              |
| `student_id`                   | uuid → `auth.users` (restrict), not null, default `auth.uid()`  |
| `first_name`, `last_name`      | text, not blank, max 100                                        |
| `reason`                       | text, not blank, max 1000                                       |
| `scheduled_at`                 | timestamptz, not null, before 2100                              |
| `status`                       | `scheduled` (default), `completed`, `cancelled`                 |
| `completed_at`, `cancelled_at` | timestamptz, set by trigger                                     |
| `created_at`, `updated_at`     | timestamptz                                                     |
| `version`                      | integer, starts at 1, a trigger adds 1 at each change. The ETag |
| `search_text`                  | generated from the names and reason, for admin search           |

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

[api.md](api.md) gives the rules of the API. [openapi.json](openapi.json) gives each route, field and response. The Zod schemas that validate requests make the OpenAPI document, so the document and the code cannot disagree. A test checks this.

- **Versions:** all routes start with `/api/v1`. The app and the API deploy together, so one version is enough now. A change that can stop a client from working gets `/api/v2`.
- **Errors:** RFC 9457 problem details, with the `application/problem+json` media type. `type` identifies the error and links to its section in api.md. `instance` contains the request ID. `errors` gives each invalid field, with a JSON Pointer.
- **Changes at the same time:** each consultation has a version, which a trigger increases at each change. The API sends it as an ETag. `PATCH` must send `If-Match`. If the version changed, the API sends 412, and the app gets the latest data. Without `If-Match`, the API sends 428. Two simultaneous changes from the same version: one succeeds and one gets 412.
- **Request size:** 16 KB at most, else 413. Next.js cuts larger bodies at 10 MB without an error, so the API checks the size itself.
- **Unknown routes:** a problem response with 404, not an HTML page.
- "My consultations" always filters by `student_id`, because RLS lets `read_all` users see every row.
- All reads and writes go through the API: no Server Actions, and no data fetching in Server Components. Pages use TanStack Query for caching, loading and error states. Layouts only check the session and permissions, for redirects.
  Trade-off: data arrives one request after the page loads, in exchange for a single consistent path to it.

**Pagination:** cursor-based, 20 per page, max 100. Returns `{ data, nextCursor }`. Consultations sort by `(scheduled_at, id)`: soonest first for Upcoming, latest first for History and the admin list. The cursor is validated before use, and timestamps are passed through as strings because JavaScript dates lose Postgres's microseconds. Each query also bounds `scheduled_at`, so Postgres can jump to the right place in the index. On 300,000 rows this took a late page from 24 ms to 0.2 ms.
Trade-off: no page numbers or total, and a booking rescheduled mid-browse can move between pages.

The student list uses "Load more". The admin table uses Previous/Next, remembering the cursors of pages already visited.

**Admin search:** matches part of a name or reason through a generated `search_text` column. There is deliberately no trigram index. Under RLS, Postgres must check row access before running a text match, so it cannot use one. Measured on 300,000 rows: under 1 ms for a common word, about 130 ms when nothing matches. If that became too slow, the next step is a permission-checked `SECURITY DEFINER` search function, which could use the index. That moves the access check out of RLS for that one query, so it is not worth it yet.

**Form errors:** shown on submit, then cleared as each one is fixed, so nobody is told off while still typing. Each message sits by its field with an icon, so it never relies on colour alone, and focus moves to the first field with a problem.

**Passwords:** at least 8 characters with a letter and a number. One list of rules drives both the signup schema and the live checklist. Supabase enforces the same rules, so calling it directly does not avoid them. Login only checks that a password was entered, so a later rule change would not lock anyone out.

**Validation:** shared Zod schemas. Client for feedback, server for enforcement, database as backstop.

**Protection**

- CSRF: data-changing routes reject a request whose `Origin` is missing or doesn't match our host. A hosting proxy must pass on the original `Host` header, or every change is refused. No GET changes data.
- A content security policy with a new nonce for each request, so injected scripts do not run. Styles still allow `unsafe-inline`, which the menus and dialogs need. Also `frame-ancestors 'none'` and `nosniff`.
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
8. The app runs locally. There is no hosted version.
9. A user with bookings cannot be deleted, to protect the records. Erasing someone's data would mean anonymising their bookings first. How long to keep records is a business decision.
10. The booking form offers half-hour times from 7:00 am to 9:00 pm. This is a convenience, not a rule: the API accepts any future time.

## Login limits

Supabase Auth limits requests by IP address. With a BFF it normally sees only our server's IP, so all users would share one allowance: 150 logins and session refreshes, and 30 signups, every 5 minutes. Refreshes alone would reach that at about 1,800 active users, and one attacker could use it up for everyone. Other requests do not count, because the server verifies tokens itself. That needs a project with asymmetric signing keys.

**Auth gateway:** signup, login and refresh go through a small Supabase Edge Function, `supabase/functions/auth-gateway`. It passes on the user's own IP, so each IP gets its own allowance.

```
Browser -> Next.js --(user's IP + shared secret)--> auth-gateway --(secret key)--> Supabase Auth
```

- Supabase only accepts a forwarded IP with its secret key, which can bypass RLS. The key stays in the function, so the app never holds it.
- The app and the function share a separate secret. If it leaked, someone could fake IPs to avoid the limit, but not read any data.
- The function forwards those three calls and nothing else.
- The IP is the last address in `X-Forwarded-For`, which the load balancer adds. Earlier ones could be faked.
- Without `AUTH_GATEWAY_SECRET`, the app calls Supabase directly. That is the off switch if the function fails.

**Tested** on the local Auth version with IP forwarding on. During 60 simultaneous logins from one IP, a user on another IP was let in at once. With the gateway off, that user was refused.

**Shared IPs:** a school is still one IP, and Supabase accepts about 30 requests at once from an IP, however high the limit is. Signup and login therefore wait and retry up to three times. With the limit raised, 60 simultaneous signups all got through in under 5 seconds, instead of 30.

**When a limit is reached, or the gateway fails:** an expired session is kept, not deleted, so nobody is logged out by a busy moment. The API returns a 503 and the page retries.

**Required before launch:**

1. Turn on IP forwarding in the Supabase dashboard, deploy the function, and set the shared secret in both places. The local Supabase settings do not include this switch, so locally the IP is sent but not used.
2. Check that the hosting load balancer adds the user's IP to the end of `X-Forwarded-For`.
3. Raise the per-IP limits enough for a large school, and add a CAPTCHA to login and signup to make the extra password guesses harder to use. Supabase's own CAPTCHA check is not enough here. Supabase does not check the CAPTCHA for requests with the secret key, and the gateway uses that key. Thus the gateway must check the CAPTCHA token with the CAPTCHA provider before it sends the request. A direct call to Supabase, without the gateway, still has to pass Supabase's own check.
4. Monitor the function, because login depends on it.
5. Load test login at the expected peak.

**Alternatives:**

| Option                      | Why not                                                                                                      |
| --------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Forward the IP from the app | The app would hold a key that can bypass RLS                                                                 |
| Only raise the shared limit | One attacker could still use it up, and anyone calling Supabase directly would get far more password guesses |
| Log in from the browser     | Common and reasonable, but JavaScript could read the tokens. Admins can see data about minors                |

## Load test

Run on one laptop (12 cores) that also ran Supabase and the test itself, so the numbers are rough. The database held 300,000 bookings. The traffic was 30% dashboard pages, 30% lists, 30% totals and 10% new bookings, from 40 accounts.

The first test showed the database was not the limit. Next.js used a full core, and Supabase's API layer used several. The dashboard totals made four calls to Supabase: one for permissions and three for counts. `my_consultation_stats()` replaced the three counts with one.

| 100 requests at once, average of 3 runs | Before | After  |
| --------------------------------------- | ------ | ------ |
| Requests per second                     | 538    | 636    |
| Totals, 95% faster than                 | 444 ms | 258 ms |

There were no errors. At 400 at once, one server (before the change) still answered everything, with 95% under 1.3 seconds. Opening 400 connections in the same instant dropped some, probably because macOS queues only 128. Three servers handled more than one, but sharing a laptop hides how well that scales.

## With more time

- Email confirmation and password reset. Confirmation would also stop signup revealing which emails are registered.
- **Required before launch:** the steps in "Login limits" above.
- Rate limiting on booking routes, using a shared store or the hosting edge. An in-memory counter fails across several instances.
- Admin filters, browser tests, monitoring.

## Possible next step: role editor

Not built. Admins would create roles from existing permissions and assign them to users. New permissions still need a migration, because each needs code and a policy.

It would add a `roles.manage` permission, a `profiles` table (so admins can find users by email without exposing `auth.users`), and `/admin/roles` and `/admin/users` with matching APIs.

Safety rules, enforced in the database:

- `student` and `admin` can't be edited or deleted.
- `roles.manage` belongs only to `admin`. Anyone else holding it could promote themselves.
- The last admin can't be removed, checked under a lock so simultaneous removals can't leave zero.
- A role still assigned to anyone can't be deleted.
- Multi-row saves go through a Postgres function, so they fully succeed or fully fail.
