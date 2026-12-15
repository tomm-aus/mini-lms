# Mini LMS

A small app where students book consultations and admins can see all of them. Built for the Contour Education software engineer task.

The Git repository is private. Access is happily provided on request.

Built with Next.js 16 (App Router), TypeScript, Supabase, Tailwind and shadcn/ui.

## Setup

You need Node 24 (`nvm use` reads `.nvmrc`) and Docker Desktop or another Docker engine. Docker must be running, because Supabase runs locally in containers. You don't need a Supabase account, and `npm install` installs the Supabase CLI.

The first `npm run db:start` downloads about 8 GB of images and can take several minutes. It needs port 3000 and ports 54320–54329, so stop any other local Supabase project first.

```bash
npm install
npm run db:start     # starts Supabase, with the migrations and login function (slow the first time)
npm run env:local    # writes .env.local from the running Supabase
npm run db:seed      # adds demo users and bookings
npm run dev
```

Open http://localhost:3000. The password for every demo account is `password123`.

| Email               | Role    |
| ------------------- | ------- |
| `ada@example.com`   | Student |
| `sam@example.com`   | Student |
| `admin@example.com` | Admin   |

To start again with a clean database, run `npm run db:reset` and then `npm run db:seed`. To stop Supabase, run `npm run db:stop`.

If login shows "We're very busy right now", the login function may not be running. Restart Supabase with `npm run db:stop` and `npm run db:start`. To skip the function, empty `AUTH_GATEWAY_SECRET` in `.env.local` and restart the app.

### Making someone an admin

New accounts are always students. To add the admin role, open Supabase Studio at http://127.0.0.1:54323 and run this in the SQL editor:

```sql
insert into public.user_roles (user_id, role_key)
select id, 'admin' from auth.users where email = 'you@example.com';
```

It applies on the next request, without logging in again. A user can hold both roles.

## What it does

Students can:

- sign up, log in and log out
- book a consultation with a first name, last name, reason, date and time
- see their own bookings and simple totals
- mark a booking complete or incomplete
- reschedule or cancel a booking

Admins can view and search every student's bookings. They can't change them.

## How it works

```
Browser  ->  Next.js API routes  -[data, as the user]->      Supabase REST API -> Postgres (RLS)
                                 -[signup, login, refresh]-> auth-gateway function -> Supabase Auth
                                 -[logout]->                 Supabase Auth
```

The browser only ever calls the Next.js API. The API then calls Supabase as the logged-in user, so Postgres row level security (RLS) applies to every query without exception. All data goes through API routes. There are no Server Actions.

Signup, login and refresh requests are routed through an auth-gateway function which forwards the user's IP address to Supabase for rate limiting.

| Folder                | Contents                                               |
| --------------------- | ------------------------------------------------------ |
| `src/app`             | Pages and API routes                                   |
| `src/features`        | Auth and consultations: components, schemas, data code |
| `src/config`          | Navigation links and the permission each one needs     |
| `src/lib`             | Shared code: Supabase clients, permissions, errors     |
| `supabase/migrations` | Database schema, RLS policies and triggers             |
| `supabase/functions`  | The login function                                     |
| `tests`               | Unit, database and API tests                           |
| `docs/api.md`         | API rules and every error type                         |
| `docs/openapi.json`   | OpenAPI 3.1 description of every route                 |
| `docs/design.md`      | Full design notes                                      |

### Database

```mermaid
erDiagram
  auth_users ||--o{ consultations : books
  auth_users ||--o{ user_roles : has
  roles ||--o{ user_roles : "given to"
  roles ||--o{ role_permissions : has
  permissions ||--o{ role_permissions : "part of"

  consultations {
    uuid id PK
    uuid student_id FK
    text first_name
    text last_name
    text reason
    timestamptz scheduled_at
    enum status "scheduled, completed, cancelled"
    timestamptz completed_at
    timestamptz cancelled_at
    timestamptz created_at
    timestamptz updated_at
    integer version "the ETag, +1 at each change"
    text search_text "generated, for admin search"
  }
  user_roles {
    uuid user_id PK, FK
    text role_key PK, FK
  }
  roles {
    text key PK
    text name
  }
  role_permissions {
    text role_key PK, FK
    text permission_key PK, FK
  }
  permissions {
    text key PK
    text description
  }
```

## Decisions

### The browser doesn't call Supabase directly

Login tokens are kept in `httpOnly` cookies, so JavaScript on the page can't read them. This matters most for admins, who can see details about students, some of whom may be under 18. It also gives the app one place for validation and errors.

The cost is an extra network hop, more code, and extra work to give each user their own login limit (see [Limits](#limits)). Calling Supabase from the browser is also a reasonable choice, and simpler.

### RLS is used

RLS is the main access control. If an API route had a bug, students still couldn't read or change each other's bookings. The Next.js app never holds Supabase's secret key, because that key can bypass RLS. It is used in two other places: the login function (see [Limits](#limits)), which only forwards signup, login and refresh, and the local seed script and tests. None of them keep it in a file.

### Roles are made of permissions

A user has roles, and a role has permissions. The code and the RLS policies check permissions, not role names.

| Permission                 | Student | Admin |
| -------------------------- | ------- | ----- |
| `consultations.manage_own` | Yes     |       |
| `consultations.read_all`   |         | Yes   |

This is more than two roles need. I chose it because a role that combines existing permissions only needs new rows, not code changes. A role with a new kind of access, such as a tutor who sees only their own students, still needs a new permission and policy. Users can't read or edit the role tables, so they can't promote themselves.

### The database enforces the booking rules

A trigger stops bookings in the past and invalid status changes. For example, a cancelled booking can't be reopened. These rules apply even to someone who calls Supabase directly. Cancelled bookings are kept, not deleted.

### Dates are stored in UTC

Times are stored as `timestamptz` and shown in the viewer's timezone. The API rejects dates without a timezone. Tests cover the end of daylight saving in Melbourne, and Brisbane, which doesn't have it.

### The API follows published standards

- Routes start with `/api/v1`, so a later breaking change can use `/api/v2`.
- Errors use RFC 9457 problem details. Each error type has a link to its description.
- A change to a booking must send the version it started from, in the `If-Match` header. If someone changed the booking first, the API refuses with 412, so one change cannot silently overwrite another.
- An OpenAPI 3.1 document describes every route. It is made from the same Zod schemas that check requests, and a test fails if it is out of date. Run `npm run docs:api` to update it.

### Lists load a page at a time

Lists use cursor pagination: each page continues from the last row of the one before. Postgres can jump straight to that row in the index, so later pages stay fast. There are no page numbers or totals.

### Other security measures

- API routes that change data reject requests from other sites.
- Logging out ends access immediately. Each request checks that the session still exists, so a copied token stops working too.
- A content security policy blocks injected scripts.
- Login gives the same error for a wrong password and an unknown email. Signup does reveal that an email is registered. Fixing that needs email confirmation.
- Input is checked in the form, again in the API, and again by database constraints.
- Pages return a 404 to users without permission. The API returns a 403.
- Logs don't include names, emails or booking reasons.

## Limits

**Logins and signups.** Supabase limits these by IP address: by default, 150 logins and session refreshes, and 30 signups, every 5 minutes. Requests normally come from the server, so all users would share one limit. To avoid that, they go through a small Supabase Edge Function that passes on each user's own IP.

A school still shares one IP, so signup and login also wait and retry when Supabase is busy. Before launch, the limits need raising to suit a large school, with a CAPTCHA to discourage password guessing. Supabase's IP forwarding also has to be turned on in its dashboard. The local version can't do that from its settings, so I tested it separately. The steps and results are in [docs/design.md](docs/design.md#login-limits).

**Admin search.** I tested it with 300,000 bookings. A common word took under 1 ms. A search with no matches took about 130 ms, because it checks every row.

**Load.** I load tested the dashboard and booking on my laptop, with 300,000 bookings and 100 requests at once. One server handled about 640 requests a second, and 95% took under about 260 ms. If 12,000 students each opened the dashboard once a minute, that would be about 600 a second, so a real launch needs several servers. The app keeps no state in memory, so they can be added. Everything shared one machine, so these are rough numbers. I haven't tested a hosted setup or a login rush.

## Assumptions

- Anyone can sign up, and every new account is a student.
- The name on a booking is the person attending. It starts as the account holder's name and can be changed.
- Students mark their own bookings complete, at any time.
- A completed booking must be marked incomplete before it can be rescheduled or cancelled.
- The form offers half-hour times from 7:00 am to 9:00 pm. The API accepts any future time.
- There are no tutors, time slots or capacity limits, because the brief doesn't mention them.
- Email confirmation is turned off, so the app is easy to run locally.

## Tests

```bash
npm run test:unit    # validation, dates, pagination cursors
npm run test:db      # RLS, roles and booking rules, against local Supabase

# These need the app running in another terminal: npm run build && npm start
npm run test:api     # login, permissions, bookings and errors
```

The database tests call Supabase directly, as an attacker could. They try to read another student's bookings, book as someone else, and gain the admin role.

The tests leave users and bookings behind. Run `npm run db:reset` and `npm run db:seed` afterwards for clean demo data.

GitHub Actions runs all the tests, linting, type checks and a build on every push to `main` and every pull request.

## With more time

- Email confirmation and password reset
- The login changes described in [Limits](#limits)
- Rate limiting on the booking routes
- A load test of a hosted setup, including login
- Automated browser tests
- A page for admins to manage roles

## Use of AI

I used Claude Code to help design, write and test this project. I made the design decisions and can explain them.
