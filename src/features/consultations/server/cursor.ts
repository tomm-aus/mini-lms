import { z } from "zod";
import { ApiError } from "@/lib/api/api-error";

// Validated strictly because these values go into a database filter string.
const cursorSchema = z.object({
  // Kept as a string: a JavaScript Date would drop Postgres's microseconds.
  scheduledAt: z.iso.datetime({ offset: true }),
  id: z.uuid(),
});

export type Cursor = z.infer<typeof cursorSchema>;

export function encodeCursor({ scheduledAt, id }: Cursor): string {
  return Buffer.from(JSON.stringify({ scheduledAt, id })).toString("base64url");
}

export function decodeCursor(value: string): Cursor {
  try {
    const json = Buffer.from(value, "base64url").toString("utf8");
    return cursorSchema.parse(JSON.parse(json));
  } catch {
    throw new ApiError(400, "invalid_cursor", "The page link is not valid.");
  }
}
