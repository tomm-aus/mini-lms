import { describe, expect, it } from "vitest";
import {
  bookingInput,
  clientWithToken,
  createStudent,
  grantRole,
} from "../support/database";

const PERMISSION_DENIED = "42501";
const SESSION_ENDED = "LMS03";

describe("roles and permissions", () => {
  it("gives a new user only the student permission", async () => {
    const student = await createStudent();
    const { data } = await student.client.rpc("my_permissions");
    expect(data).toEqual(["consultations.manage_own"]);
  });

  it("ignores a role supplied at signup", async () => {
    const student = await createStudent({ role: "admin" });
    const { data } = await student.client.rpc("my_permissions");
    expect(data).toEqual(["consultations.manage_own"]);
  });

  it("stops users reading or changing roles", async () => {
    const { id, client } = await createStudent();
    const read = await client.from("user_roles").select("role_key");
    const promote = await client
      .from("user_roles")
      .insert({ user_id: id, role_key: "admin" });
    const widen = await client.from("role_permissions").insert({
      role_key: "student",
      permission_key: "consultations.read_all",
    });

    expect(read.error?.code).toBe(PERMISSION_DENIED);
    expect(promote.error?.code).toBe(PERMISSION_DENIED);
    expect(widen.error?.code).toBe(PERMISSION_DENIED);
  });

  it("ends access at logout, even for a copied token", async () => {
    const { client } = await createStudent();
    const { data } = await client.auth.getSession();
    const thief = clientWithToken(data.session!.access_token);
    const before = await thief.rpc("my_permissions");
    await client.auth.signOut({ scope: "local" });
    const after = await thief.rpc("my_permissions");
    expect(before.data).toEqual(["consultations.manage_own"]);
    const bookings = await thief.from("consultations").insert(bookingInput());
    expect(after.error?.code).toBe(SESSION_ENDED);
    expect(bookings.error?.code).toBe(PERMISSION_DENIED);
  });

  it("applies a role change without a new login", async () => {
    const user = await createStudent();
    await grantRole(user.id, "admin");
    const { data } = await user.client.rpc("my_permissions");
    expect(data).toContain("consultations.read_all");
  });
});
