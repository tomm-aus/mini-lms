import { beforeAll, describe, expect, it } from "vitest";
import {
  anonymousClient,
  book,
  bookingInput,
  createAdmin,
  createStudent,
  daysFromNow,
  type TestUser,
} from "../support/database";

const PERMISSION_DENIED = "42501";

describe("consultation access", () => {
  let owner: TestUser;
  let otherStudent: TestUser;
  let admin: TestUser;
  let bookingId: string;

  beforeAll(async () => {
    [owner, otherStudent, admin] = await Promise.all([
      createStudent(),
      createStudent(),
      createAdmin(),
    ]);
    bookingId = await book(owner);
  });

  it("hides a booking from other students", async () => {
    const { data } = await otherStudent.client
      .from("consultations")
      .select("id");
    expect(data).toEqual([]);
  });

  it("stops other students changing a booking", async () => {
    const { data } = await otherStudent.client
      .from("consultations")
      .update({ status: "cancelled" })
      .eq("id", bookingId)
      .select("id");
    expect(data).toEqual([]);
  });

  it("stops a student booking as someone else", async () => {
    const { error } = await otherStudent.client
      .from("consultations")
      .insert({ ...bookingInput(), student_id: owner.id });
    expect(error?.code).toBe(PERMISSION_DENIED);
  });

  it("stops an owner changing protected fields or deleting", async () => {
    const table = owner.client.from("consultations");
    const edit = await table
      .update({ created_at: daysFromNow(-30) })
      .eq("id", bookingId);
    const remove = await table.delete().eq("id", bookingId);
    expect(edit.error?.code).toBe(PERMISSION_DENIED);
    expect(remove.error?.code).toBe(PERMISSION_DENIED);
  });

  it("lets an admin read every booking but change none", async () => {
    const otherBookingId = await book(otherStudent);
    const read = await admin.client
      .from("consultations")
      .select("id")
      .in("id", [bookingId, otherBookingId]);
    const update = await admin.client
      .from("consultations")
      .update({ status: "cancelled" })
      .eq("id", bookingId)
      .select("id");

    expect(read.data).toHaveLength(2);
    expect(update.data).toEqual([]);
  });

  it("refuses logged-out callers", async () => {
    const { error } = await anonymousClient.from("consultations").select("id");
    expect(error?.code).toBe(PERMISSION_DENIED);
  });
});
