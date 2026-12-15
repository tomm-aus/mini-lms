import { randomInt, randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import type { Consultation } from "@/features/consultations/types";
import { Browser, signUp, signUpAdmin } from "../support/browser";
import { daysFromNow, grantRole } from "../support/database";

const PATH = "/api/v1/consultations";
const ADMIN_PATH = "/api/v1/admin/consultations";
type Account = Awaited<ReturnType<typeof signUp>>;

const details = (scheduledAt: string) => ({
  firstName: "Ada",
  lastName: "Lovelace",
  reason: "Exam preparation",
  scheduledAt,
});

async function book({ browser }: Account, scheduledAt: string) {
  const { json } = await browser.post(PATH, details(scheduledAt));
  return json.data as Consultation;
}

/** Gets the latest ETag, then sends the change. The app does the same. */
async function change({ browser }: Account, id: string, changes: object) {
  const { response } = await browser.request(`${PATH}/${id}`);
  return browser.patch(`${PATH}/${id}`, changes, response.headers.get("etag"));
}

async function listIds({ browser }: Account, path = PATH) {
  const { json } = await browser.request(path);
  return json.data.map(({ id }: Consultation) => id);
}

describe("consultations API", () => {
  let student: Account;
  let otherStudent: Account;
  let admin: Account;

  beforeAll(async () => {
    [student, otherStudent, admin] = await Promise.all([
      signUp(),
      signUp(),
      signUpAdmin(),
    ]);
  });

  it("requires login and the right permission", async () => {
    const loggedOut = await new Browser().request(PATH);
    const studentOnAdmin = await student.browser.request(ADMIN_PATH);
    const adminOnStudent = await admin.browser.request(PATH);
    expect(loggedOut.response.status).toBe(401);
    expect(studentOnAdmin.response.status).toBe(403);
    expect(adminOnStudent.response.status).toBe(403);
  });

  it("books, completes, reopens, reschedules and cancels", async () => {
    const created = await student.browser.post(PATH, details(daysFromNow(1)));
    expect(created.response.status).toBe(201);
    expect(created.json.data.status).toBe("scheduled");

    const { id } = created.json.data;
    const newTime = daysFromNow(2);
    const completed = await change(student, id, { status: "completed" });
    const reopened = await change(student, id, { status: "scheduled" });
    const moved = await change(student, id, { scheduledAt: newTime });
    const cancelled = await change(student, id, { status: "cancelled" });

    expect(completed.json.data.completedAt).not.toBeNull();
    expect(reopened.json.data.completedAt).toBeNull();
    expect(Date.parse(moved.json.data.scheduledAt)).toBe(Date.parse(newTime));
    expect(cancelled.json.data.cancelledAt).not.toBeNull();
  });

  it("refuses a change that starts from an old version", async () => {
    const { id, etag } = await book(student, daysFromNow(6));
    const path = `${PATH}/${id}`;
    const first = await student.browser.patch(
      path,
      { status: "completed" },
      etag,
    );
    const second = await student.browser.patch(
      path,
      { status: "cancelled" },
      etag,
    );
    const missing = await student.browser.patch(
      path,
      { status: "scheduled" },
      null,
    );

    expect(first.response.headers.get("etag")).toBe('"2"');
    expect(second.response.status).toBe(412);
    expect(missing.response.status).toBe(428);
    const { json } = await student.browser.request(path);
    expect(json.data.status).toBe("completed");
  });

  it("explains a body error that belongs to no field", async () => {
    const { id, etag } = await book(student, daysFromNow(9));
    const { response, json } = await student.browser.patch(
      `${PATH}/${id}`,
      {},
      etag,
    );
    expect(response.status).toBe(400);
    expect(json.detail).toBe("Send either scheduledAt or status");
  });

  it("rejects unknown fields in a booking", async () => {
    const { response, json } = await student.browser.post(PATH, {
      ...details(daysFromNow(9)),
      studentId: "someone-else",
    });
    expect(response.status).toBe(400);
    expect(json.detail).toContain("studentId");
  });

  it("accepts If-Match: * for any version", async () => {
    const { id } = await book(student, daysFromNow(10));
    const { response } = await student.browser.patch(
      `${PATH}/${id}`,
      { status: "completed" },
      "*",
    );
    expect(response.status).toBe(200);
  });

  it("lets only one of two simultaneous changes through", async () => {
    const { id, etag } = await book(student, daysFromNow(6));
    const path = `${PATH}/${id}`;
    const results = await Promise.all([
      student.browser.patch(path, { status: "completed" }, etag),
      student.browser.patch(path, { status: "cancelled" }, etag),
    ]);
    const statuses = results.map(({ response }) => response.status).sort();
    expect(statuses).toEqual([200, 412]);
  });

  it("treats another student's booking as missing", async () => {
    const { id } = await book(student, daysFromNow(3));
    const update = { status: "cancelled" };
    const attempts = await Promise.all(
      [id, randomUUID(), "not-a-uuid"].map((target) =>
        otherStudent.browser.patch(`${PATH}/${target}`, update, '"1"'),
      ),
    );
    expect(attempts.map(({ response }) => response.status)).toEqual([
      404, 404, 404,
    ]);
  });

  it("rejects past dates and changes to cancelled bookings", async () => {
    const past = await student.browser.post(PATH, details(daysFromNow(-1)));
    expect(past.response.status).toBe(400);
    expect(past.json.errors[0].pointer).toBe("#/scheduledAt");

    const { id } = await book(student, daysFromNow(4));
    const movedToPast = await change(student, id, {
      scheduledAt: daysFromNow(-1),
    });
    expect(movedToPast.json.errors).toEqual([
      { pointer: "#/scheduledAt", detail: "Choose a time in the future" },
    ]);

    await change(student, id, { status: "cancelled" });
    const reschedule = await change(student, id, {
      scheduledAt: daysFromNow(5),
    });
    expect(reschedule.response.status).toBe(409);
  });

  it.each([
    ["a null character", { reason: "a\0b" }],
    ["half an emoji", { firstName: "\ud800" }],
    ["a date past 2099", { scheduledAt: "9999-12-31T23:59:59-12:00" }],
  ])("rejects %s", async (_, changes) => {
    const { response } = await student.browser.post(PATH, {
      ...details(daysFromNow(8)),
      ...changes,
    });
    expect(response.status).toBe(400);
  });

  it("saves a double-clicked booking once", async () => {
    const input = details(daysFromNow(6));
    const clicks = await Promise.all([
      student.browser.post(PATH, input),
      student.browser.post(PATH, input),
    ]);
    const statuses = clicks.map(({ response }) => response.status).sort();
    expect(statuses).toEqual([201, 409]);
  });

  it("shows only your own bookings, even if you can read all", async () => {
    const both = await signUp();
    await grantRole(both.id, "admin");
    const own = await book(both, daysFromNow(7));
    const other = await book(otherStudent, daysFromNow(7));

    expect(await listIds(both)).toEqual([own.id]);
    const stats = await both.browser.request(`${PATH}/stats`);
    expect(stats.json.data).toEqual({ upcoming: 1, overdue: 0, completed: 0 });
    const all = await listIds(both, `${ADMIN_PATH}?limit=100`);
    expect(all).toContain(own.id);
    expect(all).toContain(other.id);
  });

  it("sorts each view and counts by status", async () => {
    const account = await signUp();
    const bookings: Consultation[] = [];
    for (const day of [3, 1, 2, 5, 4]) {
      bookings.push(await book(account, daysFromNow(day)));
    }
    const [day3, day1, day2, day5, day4] = bookings.map(({ id }) => id);
    await change(account, day5, { status: "completed" });
    await change(account, day4, { status: "cancelled" });

    const firstPage = await account.browser.request(
      `${PATH}?view=todo&limit=2`,
    );
    const { nextCursor, data } = firstPage.json;
    const secondPage = await listIds(
      account,
      `${PATH}?view=todo&limit=2&cursor=${nextCursor}`,
    );

    expect(data.map(({ id }: Consultation) => id)).toEqual([day1, day2]);
    expect(secondPage).toEqual([day3]);
    expect(await listIds(account, `${PATH}?view=done`)).toEqual([day5, day4]);

    const stats = await account.browser.request(`${PATH}/stats`);
    expect(stats.json.data).toEqual({ upcoming: 3, overdue: 0, completed: 1 });
  });

  it("searches names and reasons for admins", async () => {
    const tag = randomUUID();
    const bookAs = (changes: object) =>
      student.browser.post(PATH, {
        ...details(daysFromNow(randomInt(1000, 9000))),
        ...changes,
      });
    const { json: byName } = await bookAs({ firstName: "Zoë", lastName: tag });
    const { json: byReason } = await bookAs({ reason: `100% ${tag}` });
    const search = (text: string) =>
      listIds(admin, `${ADMIN_PATH}?search=${encodeURIComponent(text)}`);

    expect(await search(`zoë ${tag.toUpperCase()}`)).toEqual([byName.data.id]);
    expect(await search(`100% ${tag}`)).toEqual([byReason.data.id]);
    expect(await search(`100_ ${tag}`)).toEqual([]);
    expect(await search(tag)).toHaveLength(2);
  });

  it("rejects invalid page options", async () => {
    const badCursor = await student.browser.request(`${PATH}?cursor=tampered`);
    const badLimit = await student.browser.request(`${PATH}?limit=101`);
    expect(badCursor.response.status).toBe(400);
    expect(badLimit.response.status).toBe(400);
  });

  it("pages through equal times without gaps or repeats", async () => {
    const time = new Date(
      Date.UTC(2090 + randomInt(9), 0, 1) + randomInt(1e10),
    ).toISOString();
    const students = await Promise.all(Array.from({ length: 5 }, signUp));
    const booked = await Promise.all(students.map((s) => book(s, time)));

    const bookedIds = booked.map(({ id }) => id).sort();
    const isDone = () => bookedIds.every((id) => seen.includes(id));
    const seen: string[] = [];
    let cursor: string | null = "";
    while (cursor !== null && !isDone()) {
      const query = cursor ? `&cursor=${cursor}` : "";
      const { json } = await admin.browser.request(
        `${ADMIN_PATH}?limit=2${query}`,
      );
      seen.push(...json.data.map(({ id }: Consultation) => id));
      cursor = json.nextCursor;
    }

    const seenBookedIds = seen.filter((id) => bookedIds.includes(id)).sort();
    expect(seenBookedIds).toEqual(bookedIds);
    expect(new Set(seen).size).toBe(seen.length);
  });
});
