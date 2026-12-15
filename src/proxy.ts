import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { ApiError, problemResponse } from "@/lib/api/api-error";
import { buildContentSecurityPolicy } from "@/lib/content-security-policy";
import { refreshSession } from "@/lib/supabase/proxy";

const CSP_HEADER = "Content-Security-Policy";
const PUBLIC_PAGES = ["/login", "/signup"];

/**
 * Refreshes sessions and sends visitors who are not logged in to the login
 * page. This is not a security check. Each API route checks access.
 */
export async function proxy(request: NextRequest) {
  const policy = buildContentSecurityPolicy(randomUUID());
  // Next.js reads the nonce from here and adds it to its scripts.
  request.headers.set(CSP_HEADER, policy);

  const response = await route(request);
  response.headers.set(CSP_HEADER, policy);
  return response;
}

async function route(request: NextRequest): Promise<NextResponse> {
  const { response, status } = await refreshSession(request);
  const { pathname } = request.nextUrl;

  // API clients need a 401 problem from the route, not a redirect to a page.
  const isApiRequest = pathname.startsWith("/api/");
  if (status === "unknown" && isApiRequest) return unavailable();

  const isAllowed = status !== "none" || isApiRequest;
  if (isAllowed || PUBLIC_PAGES.includes(pathname)) return response;

  // Keep the refreshed headers. They delete the cookies of an expired session.
  const redirect = NextResponse.redirect(new URL("/login", request.url));
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  redirect.headers.set("Cache-Control", "private, no-store");
  return redirect;
}

/** Answers here, because the refresh in a route can delete the session. */
function unavailable(): NextResponse {
  const requestId = randomUUID();
  const response = problemResponse(
    new ApiError(
      503,
      "auth_unavailable",
      "We’re very busy right now. Try again in a moment.",
    ),
    requestId,
  );
  response.headers.set("X-Request-Id", requestId);
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Retry-After", "5");
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
