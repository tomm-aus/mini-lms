import "server-only";
import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import { ApiError, problemResponse } from "./api-error";

type Handler<Context> = (
  request: NextRequest,
  context: Context,
) => Promise<Response>;

const SAFE_METHODS = ["GET", "HEAD", "OPTIONS"];
const INTERNAL_ERROR = new ApiError(
  500,
  "internal_error",
  "Something went wrong.",
);

/**
 * Gives each route handler the same origin check, error format, request ID and
 * cache rules. Thus each handler contains only its own logic.
 */
export function apiRoute<Context>(handler: Handler<Context>): Handler<Context> {
  return async (request, context) => {
    const requestId = randomUUID();
    const response = await runHandler(handler, request, context, requestId);
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("X-Request-Id", requestId);
    return response;
  };
}

async function runHandler<Context>(
  handler: Handler<Context>,
  request: NextRequest,
  context: Context,
  requestId: string,
): Promise<Response> {
  try {
    assertSameOrigin(request);
    return await handler(request, context);
  } catch (error) {
    return toErrorResponse(error, request, requestId);
  }
}

/** Stops CSRF. Browsers always send Origin with requests that change data. */
function assertSameOrigin(request: NextRequest): void {
  if (SAFE_METHODS.includes(request.method)) return;

  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin && URL.canParse(origin) && new URL(origin).host === host) return;

  throw new ApiError(403, "invalid_origin", "Request origin is not allowed.");
}

function toErrorResponse(
  error: unknown,
  request: NextRequest,
  requestId: string,
): Response {
  if (error instanceof ApiError) return problemResponse(error, requestId);

  logUnexpectedError(error, request, requestId);
  return problemResponse(INTERNAL_ERROR, requestId);
}

/**
 * Does not log request bodies or error details, because they can contain
 * personal data.
 */
function logUnexpectedError(
  error: unknown,
  request: NextRequest,
  requestId: string,
): void {
  const { name, message, code } = Object(error) as Partial<Error> & {
    code?: string;
  };
  console.error(
    JSON.stringify({
      requestId,
      method: request.method,
      path: request.nextUrl.pathname,
      error: { name, code, message },
    }),
  );
}
