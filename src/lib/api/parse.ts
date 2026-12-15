import "server-only";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { ApiError, type InputLocation } from "./api-error";

/**
 * Validates input from the client. Throws a 400 that gives each invalid field.
 */
export function parseInput<Schema extends z.ZodType>(
  schema: Schema,
  input: unknown,
  location: InputLocation = "body",
): z.output<Schema> {
  const result = schema.safeParse(input);
  if (result.success) return result.data;

  // formErrors are about the full input, for example an unknown field.
  const { formErrors, fieldErrors } = z.flattenError(result.error);
  throw new ApiError(
    400,
    "validation_failed",
    "Check the highlighted fields and try again.",
    { detail: formErrors.join(" ") || undefined, fieldErrors, location },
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
  const query = Object.fromEntries(request.nextUrl.searchParams);
  return parseInput(schema, query, "query");
}

/**
 * The largest valid request is approximately 5 KB. Next.js cuts bodies at 10 MB
 * without an error. Thus this file sets the limit.
 */
const MAX_BODY_BYTES = 16 * 1024;

const TOO_LARGE = new ApiError(
  413,
  "content_too_large",
  "The request body is too large.",
);

async function readJson(request: Request): Promise<unknown> {
  // If the header gives the size, stop before the body arrives. If not, check
  // the size after it arrives.
  const declaredSize = Number(request.headers.get("content-length") ?? 0);
  if (declaredSize > MAX_BODY_BYTES) throw TOO_LARGE;

  const body = await request.text();
  if (Buffer.byteLength(body) > MAX_BODY_BYTES) throw TOO_LARGE;

  try {
    return JSON.parse(body);
  } catch {
    throw new ApiError(400, "invalid_json", "Request body must be valid JSON.");
  }
}
