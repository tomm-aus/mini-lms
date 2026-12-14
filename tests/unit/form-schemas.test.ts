import { describe, expect, it } from "vitest";
import type { z } from "zod";
import { signupSchema } from "@/features/auth/schemas";
import { rescheduleFormSchema } from "@/features/consultations/form-schemas";

const firstError = (schema: z.ZodType, input: object) =>
  schema.safeParse(input).error?.issues[0].message;

describe("signupSchema password", () => {
  const passwordError = (password: string) =>
    firstError(signupSchema, {
      firstName: "Ada",
      lastName: "Nguyen",
      email: "ada@example.com",
      password,
    });

  it.each([
    ["", "Create a password"],
    ["abc123", "Use at least 8 characters"],
    ["12345678", "Include at least one letter (a–z)"],
    ["abcdefgh", "Include at least one number"],
    ["a1".repeat(37), "Use a shorter password (up to 72 characters)"],
    ["é".repeat(40) + "a1", "Use a shorter password (up to 72 characters)"],
    ["abcdefg1", undefined],
  ])("checks %s", (password, message) => {
    expect(passwordError(password)).toBe(message);
  });
});

describe("rescheduleFormSchema", () => {
  it.each([
    ["", "Choose a date and a time"],
    ["T", "Choose a date and a time"],
    ["2099-01-15T", "Choose a time"],
    ["T16:00", "Choose a date"],
    ["2020-01-15T16:00", "Choose a time in the future"],
    ["2099-01-15T16:00", undefined],
  ])("says what is missing from '%s'", (scheduledAt, message) => {
    expect(firstError(rescheduleFormSchema, { scheduledAt })).toBe(message);
  });
});
