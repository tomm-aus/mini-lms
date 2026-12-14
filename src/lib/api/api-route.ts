import "server-only";
import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { ApiError, type ApiErrorBody } from "./api-error";

type Handler<Context> = (
  request: NextRequest,
  context: Context,
) => Promise<Response>;

const SAFE_METHODS = ["GET", "HEAD", "OPTIONS"];

/**
 * Wraps every route handler with the same origin check, error format, request
 * id and cache rules, so handlers only contain their own logic.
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

/** Blocks CSRF: browsers always send Origin on requests that change data. */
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
  if (error instanceof ApiError) {
    const { status, code, message, fieldErrors } = error;
    return errorJson(status, { error: { code, message, fieldErrors } });
  }

  logUnexpectedError(error, request, requestId);
  return errorJson(500, {
    error: { code: "internal_error", message: "Something went wrong." },
  });
}

function errorJson(status: number, body: ApiErrorBody): Response {
  return NextResponse.json(body, { status });
}

/** Leaves out request bodies and error details, which can hold personal data. */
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
