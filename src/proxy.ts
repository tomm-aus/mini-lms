import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { buildContentSecurityPolicy } from "@/lib/content-security-policy";
import { refreshSession } from "@/lib/supabase/proxy";

const CSP_HEADER = "Content-Security-Policy";
const PUBLIC_PAGES = ["/login", "/signup"];

/**
 * Keeps sessions fresh and sends logged-out visitors to the login page.
 * This is a convenience, not a security check: every API route checks access.
 */
export async function proxy(request: NextRequest) {
  const policy = buildContentSecurityPolicy(randomUUID());
  // Next.js reads the nonce from here and adds it to its own scripts.
  request.headers.set(CSP_HEADER, policy);

  const response = await route(request);
  response.headers.set(CSP_HEADER, policy);
  return response;
}

async function route(request: NextRequest): Promise<NextResponse> {
  const { response, isLoggedIn } = await refreshSession(request);
  const { pathname } = request.nextUrl;

  // API callers need a JSON 401 from the route, not a redirect to a page.
  const isApiRequest = pathname.startsWith("/api/");
  if (isLoggedIn || isApiRequest || PUBLIC_PAGES.includes(pathname)) {
    return response;
  }

  // Keep the refreshed headers, which clear the cookies of an expired session.
  const redirect = NextResponse.redirect(new URL("/login", request.url));
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  redirect.headers.set("Cache-Control", "private, no-store");
  return redirect;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
