import { z } from "zod";

/** Postgres cannot store a null character, or half of an emoji. */
function isStorable(text: string): boolean {
  return text.isWellFormed() && !text.includes("\0");
}

export const textSchema = z.string().trim().refine(isStorable, {
  error: "Remove the unsupported characters",
});
