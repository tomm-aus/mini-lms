import { describe, expect, it } from "vitest";
import {
  decodeCursor,
  encodeCursor,
} from "@/features/consultations/server/cursor";

const cursor = {
  scheduledAt: "2026-12-20T01:00:00.123456+00:00",
  id: "3f0c1b9e-6a52-4c1e-9d7b-2f4a8e5c6d10",
};
const encode = (value: object) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");

describe("cursor", () => {
  it("keeps microseconds", () => {
    expect(decodeCursor(encodeCursor(cursor))).toEqual(cursor);
  });

  it.each([
    "not-a-cursor",
    encode({ ...cursor, id: "1),student_id.neq.(x" }),
    encode({ ...cursor, scheduledAt: 'x",id.gt.0' }),
  ])("rejects a tampered cursor", (value) => {
    expect(() => decodeCursor(value)).toThrow(
      expect.objectContaining({ status: 400, code: "invalid_cursor" }),
    );
  });
});
