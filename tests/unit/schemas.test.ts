import { describe, expect, it } from "vitest";
import {
  createConsultationSchema,
  updateConsultationSchema,
} from "@/features/consultations/schemas";

const valid = {
  firstName: "Ada",
  lastName: "Lovelace",
  reason: "Exam preparation",
  scheduledAt: "2099-01-15T09:00:00+11:00",
};
const isValid = (changes: object) =>
  createConsultationSchema.safeParse({ ...valid, ...changes }).success;

describe("createConsultationSchema", () => {
  it.each(["O'Brien", "李", "Anne-Marie"])("keeps the name %s", (lastName) => {
    const result = createConsultationSchema.parse({ ...valid, lastName });
    expect(result.lastName).toBe(lastName);
  });

  it("rejects blank and oversized text", () => {
    expect(isValid({ firstName: "   " })).toBe(false);
    expect(isValid({ firstName: "a".repeat(101) })).toBe(false);
    expect(isValid({ reason: "a".repeat(1001) })).toBe(false);
  });

  it("needs a future time with a timezone", () => {
    expect(isValid({ scheduledAt: "2099-01-15T09:00:00Z" })).toBe(true);
    expect(isValid({ scheduledAt: "2099-01-15T09:00:00" })).toBe(false);
    expect(isValid({ scheduledAt: "2020-01-15T09:00:00Z" })).toBe(false);
  });
});

describe("updateConsultationSchema", () => {
  it("accepts exactly one change", () => {
    const { scheduledAt } = valid;
    const accepts = (input: object) =>
      updateConsultationSchema.safeParse(input).success;
    expect(accepts({ scheduledAt })).toBe(true);
    expect(accepts({ status: "cancelled" })).toBe(true);
    expect(accepts({ scheduledAt, status: "cancelled" })).toBe(false);
    expect(accepts({})).toBe(false);
  });
});
