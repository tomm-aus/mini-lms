import "server-only";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { ApiError } from "./api-error";

/** Validates untrusted input, or throws a 400 listing each invalid field. */
export function parseInput<Schema extends z.ZodType>(
  schema: Schema,
  input: unknown,
): z.output<Schema> {
  const result = schema.safeParse(input);
  if (result.success) return result.data;

  throw new ApiError(
    400,
    "validation_failed",
    "Check the highlighted fields and try again.",
    z.flattenError(result.error).fieldErrors,
  );
}

export async function parseJson<Schema extends z.ZodType>(
  request: Request,
  schema: Schema,
): Promise<z.output<Schema>> {
  return parseInput(schema, await readJson(request));
}

export function parseQuery<Schema extends z.ZodType>(
  request: NextRequest,
  schema: Schema,
): z.output<Schema> {
  return parseInput(schema, Object.fromEntries(request.nextUrl.searchParams));
}

async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new ApiError(400, "invalid_json", "Request body must be valid JSON.");
  }
}
