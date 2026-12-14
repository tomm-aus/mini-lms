import { setTimeout as wait } from "node:timers/promises";
import { beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/lib/supabase/database.types";
import {
  book,
  bookingInput,
  createStudent,
  daysFromNow,
  type TestUser,
} from "../support/database";

type ConsultationUpdate =
  Database["public"]["Tables"]["consultations"]["Update"];

const PAST_DATE = "LMS01";
const CHANGE_NOT_ALLOWED = "LMS02";
const DUPLICATE = "23505";
const CHECK_FAILED = "23514";

describe("consultation rules", () => {
  let student: TestUser;
  let nextDay = 1;

  beforeAll(async () => {
    student = await createStudent();
  });

  const bookNextDay = () => book(student, daysFromNow(nextDay++));

  const update = (id: string, changes: ConsultationUpdate) =>
    student.client
      .from("consultations")
      .update(changes)
      .eq("id", id)
      .select("status, completed_at, cancelled_at")
      .single();

  it("rejects booking or rescheduling into the past", async () => {
    const id = await bookNextDay();
    const insert = await student.client
      .from("consultations")
      .insert(bookingInput(daysFromNow(-1)));
    const reschedule = await update(id, { scheduled_at: daysFromNow(-1) });
    expect(insert.error?.code).toBe(PAST_DATE);
    expect(reschedule.error?.code).toBe(PAST_DATE);
  });

  it.each([
    ["a date past 2099", { scheduled_at: "9999-12-31T00:00:00Z" }],
    ["a date of infinity", { scheduled_at: "infinity" }],
    ["a name padded past the limit", { first_name: `a${" ".repeat(100)}` }],
    ["a name of only whitespace", { last_name: "\n\t" }],
  ])("rejects %s", async (_, changes) => {
    const { error } = await student.client
      .from("consultations")
      .insert({ ...bookingInput(daysFromNow(300)), ...changes });
    expect(error?.code).toBe(CHECK_FAILED);
  });

  it("records and clears completion", async () => {
    const id = await bookNextDay();
    const completed = await update(id, { status: "completed" });
    const reopened = await update(id, { status: "scheduled" });
    expect(completed.data?.completed_at).not.toBeNull();
    expect(reopened.data).toMatchObject({
      status: "scheduled",
      completed_at: null,
    });
  });

  it("completes a consultation whose time has passed", async () => {
    const id = await book(student, new Date(Date.now() + 1500).toISOString());
    await wait(2000);
    const { data } = await update(id, { status: "completed" });
    expect(data?.status).toBe("completed");
  });

  it("stops completed bookings being cancelled or rescheduled", async () => {
    const id = await bookNextDay();
    await update(id, { status: "completed" });
    const cancel = await update(id, { status: "cancelled" });
    const reschedule = await update(id, { scheduled_at: daysFromNow(200) });
    expect(cancel.error?.code).toBe(CHANGE_NOT_ALLOWED);
    expect(reschedule.error?.code).toBe(CHANGE_NOT_ALLOWED);
  });

  it("makes cancellation final", async () => {
    const id = await bookNextDay();
    const cancelled = await update(id, { status: "cancelled" });
    const reopen = await update(id, { status: "scheduled" });
    const reschedule = await update(id, { scheduled_at: daysFromNow(201) });
    expect(cancelled.data?.cancelled_at).not.toBeNull();
    expect(reopen.error?.code).toBe(CHANGE_NOT_ALLOWED);
    expect(reschedule.error?.code).toBe(CHANGE_NOT_ALLOWED);
  });

  it("rejects duplicates but frees a cancelled time", async () => {
    const time = daysFromNow(nextDay++);
    const id = await book(student, time);
    const duplicate = await student.client
      .from("consultations")
      .insert(bookingInput(time));
    expect(duplicate.error?.code).toBe(DUPLICATE);

    await update(id, { status: "cancelled" });
    await expect(book(student, time)).resolves.toBeTruthy();
  });
});
