import "server-only";
import { createServerClient, type SetAllCookies } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/env";
import { isAuthUnavailable } from "./auth-availability";
import { createAuthFetch } from "./auth-gateway";
import { sessionCookieOptions } from "./cookie-options";

export type SessionStatus = "active" | "none" | "unknown";

interface SessionCheck {
  response: NextResponse;
  /** "unknown" means Supabase Auth could not answer. */
  status: SessionStatus;
}

/** Refreshes an expiring session, and reports whether there is one. */
export async function refreshSession(
  request: NextRequest,
): Promise<SessionCheck> {
  const changes: Parameters<SetAllCookies>[] = [];
  const supabase = createServerClient(
    env.SUPABASE_URL,
    env.SUPABASE_PUBLISHABLE_KEY,
    {
      cookieOptions: sessionCookieOptions,
      global: { fetch: createAuthFetch(request.headers) },
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (...change) => void changes.push(change),
      },
    },
  );

  const { data, error } = await supabase.auth.getClaims();
  // Supabase deletes the cookies after any failed refresh. Keeping them here
  // means a busy moment does not log people out.
  if (isAuthUnavailable(error)) {
    return { response: NextResponse.next({ request }), status: "unknown" };
  }

  const response = applyCookies(request, changes);
  return { response, status: data?.claims ? "active" : "none" };
}

/**
 * New cookies go onto both the request, for the page or handler about to run,
 * and the response, for the browser.
 */
function applyCookies(
  request: NextRequest,
  changes: Parameters<SetAllCookies>[],
): NextResponse {
  const cookies = changes.flatMap(([cookiesToSet]) => cookiesToSet);
  cookies.forEach(({ name, value }) => request.cookies.set(name, value));

  const response = NextResponse.next({ request });
  cookies.forEach(({ name, value, options }) =>
    response.cookies.set(name, value, options),
  );
  // Stops a CDN caching one user's session cookie for another user.
  changes
    .flatMap(([, cacheHeaders]) => Object.entries(cacheHeaders))
    .forEach(([name, value]) => response.headers.set(name, value));
  return response;
}
