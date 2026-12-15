# API reference

This document gives the rules for the Mini LMS API. [openapi.json](openapi.json) gives each route, field and response. The OpenAPI document comes from the Zod schemas that validate the requests. A test makes sure that the two documents agree with the code.

To make the OpenAPI document again after a change, run `npm run docs:api`.

## Base path and versions

All routes start with `/api/v1`. A change that can stop a client from working gets a new version, for example `/api/v2`. Examples of these changes:

- You remove or rename a field.
- You add a required field.
- You change the type or meaning of a field.

You can add an optional field or a new route without a new version.

The web app is the only client at this time. The app and the API deploy together, so only one version is necessary now.

## Authentication

Send `POST /api/v1/auth/login` or `POST /api/v1/auth/signup`. The response sets an `httpOnly` session cookie. The browser sends the cookie with each request. Browser JavaScript cannot read it.

`POST /api/v1/auth/logout` ends the session at once. A copy of the cookie stops working too.

## Permissions

Each route needs one permission:

| Permission                 | Routes                                         |
| -------------------------- | ---------------------------------------------- |
| None                       | `auth/signup`, `auth/login`                    |
| None                       | `auth/logout`                                  |
| `consultations.manage_own` | `consultations`, `consultations/{id}`, `stats` |
| `consultations.read_all`   | `admin/consultations`                          |

The database also does these checks with row level security (RLS). If a route has a bug, the database still stops access to other students' data.

## Requests

- Send JSON with `Content-Type: application/json`.
- The body must be 16 KB or less.
- A body field that the schema does not know causes a 400 response. The `detail` field of the problem names it.
- Dates use ISO 8601 with a time zone, for example `2027-03-01T09:30:00+11:00`. The API sends dates in UTC.
- Field names use camelCase.

## Responses

A response with one item puts it in `data`:

```json
{ "data": { "id": "…", "status": "scheduled", "etag": "\"1\"" } }
```

Responses with private data have `Cache-Control: private, no-store`. Each API response has an `X-Request-Id` header. Give this ID when you report a problem.

## Pages

List routes send one page at a time:

```json
{ "data": [], "nextCursor": "eyJzY2hlZHVsZWRBdCI6…" }
```

To get the next page, send `nextCursor` as the `cursor` query parameter. `nextCursor` is `null` on the last page. `limit` sets the page size. The default is 20 and the maximum is 100.

The cursor holds the position of the last row. Thus the database goes directly to the next row, and the last page is as fast as the first page.

## Changes at the same time

Each consultation has a version. The version goes up by one at each change. The API sends the version as an ETag:

- in the `ETag` header of `GET` and `PATCH /consultations/{id}`
- in the `etag` field of each consultation

To change a consultation, send its ETag in the `If-Match` header:

```http
PATCH /api/v1/consultations/0b6f…
If-Match: "3"
Content-Type: application/json

{ "status": "completed" }
```

| Result                                               | Status                    |
| ---------------------------------------------------- | ------------------------- |
| The ETag is the current version. The change is made. | 200, with the new ETag    |
| Someone changed the consultation after you got it.   | 412 Precondition Failed   |
| The `If-Match` header is not a valid ETag.           | 412 Precondition Failed   |
| The `If-Match` header is missing.                    | 428 Precondition Required |
| The `If-Match` header is `*`. The change is made.    | 200, with the new ETag    |

After a 412 response, get the consultation again. Then decide if the change is still necessary. Thus one change cannot overwrite a different change without a warning.

## Errors

All errors use the problem details format of [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457). The media type is `application/problem+json`.

```json
{
  "type": "https://github.com/tomm-aus/mini-lms/blob/main/docs/api.md#validation_failed",
  "title": "Check the highlighted fields and try again.",
  "status": 400,
  "instance": "urn:uuid:7f1e0c3a-1b2c-4d5e-8f90-1a2b3c4d5e6f",
  "errors": [
    { "pointer": "#/scheduledAt", "detail": "Choose a time in the future" }
  ]
}
```

| Field      | Meaning                                                                                     |
| ---------- | ------------------------------------------------------------------------------------------- |
| `type`     | Identifies the error. It links to the section below. Use it in your code.                   |
| `title`    | A message that you can show to the user.                                                    |
| `status`   | The HTTP status code.                                                                       |
| `instance` | Identifies this error. It contains the request ID.                                          |
| `errors`   | Only for invalid input. `pointer` is a field in the body. `parameter` is a query parameter. |

The `title` can change. Do not compare it in code. Compare `type`.

A 500 response does not give the cause. The server log records the cause with the request ID. The log does not record names, emails or reasons.

## Problem types

### validation_failed

400. One or more values are not valid. `errors` gives each value and the problem.

### invalid_json

400. The body is not valid JSON.

### invalid_cursor

400. The `cursor` is not one that the API sent. Start again from the first page.

### date_in_past

400. The time of the consultation is in the past.

### unauthenticated

401. You are not logged in, or your session ended. Log in again.

### invalid_credentials

401. The email or the password is incorrect. The response is the same for an unknown email. Thus the API does not show which emails have an account.

### forbidden

403. You do not have the permission for this route.

### invalid_origin

403. The `Origin` header is missing or is not this site. This stops cross-site request forgery (CSRF).

### not_found

404. The consultation does not exist, or it is not yours. The API gives the same response for both. Thus the API does not show which IDs exist.

### route_not_found

404. No API route has this path.

### change_not_allowed

409. The change is not possible in the current status. For example, you cannot reschedule a cancelled consultation.

### duplicate_booking

409. You have a consultation at this time.

### email_taken

409. An account with this email exists.

### edit_conflict

412. The consultation changed after you got it. Get it again, then try again.

### content_too_large

413. The body is larger than 16 KB.

### precondition_required

428. The `If-Match` header is missing.

### weak_password

400. The password does not obey the rules: 8 or more characters, with a letter and a number.

### rate_limited

429. Too many login or signup attempts. Wait some minutes, then try again.

### internal_error

500. An error that the server did not expect. Try again. If the error continues, report the `instance`.

### auth_unavailable

503. Supabase Auth cannot answer now. The response has a `Retry-After` header. Your session continues.
