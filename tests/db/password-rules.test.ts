import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { anonymousClient } from "../support/database";

describe("password rules", () => {
  it.each(["abc123", "12345678", "abcdefgh"])(
    "are enforced by Supabase itself, for %s",
    async (password) => {
      const { error } = await anonymousClient.auth.signUp({
        email: `${randomUUID()}@example.com`,
        password,
      });
      expect(error?.code).toBe("weak_password");
    },
  );
});
