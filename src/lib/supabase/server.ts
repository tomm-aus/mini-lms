import "server-only";
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies, headers } from "next/headers";
import { env } from "@/lib/env";
import { createAuthFetch } from "./auth-gateway";
import { sessionCookieOptions } from "./cookie-options";
import type { Database } from "./database.types";

export type DatabaseClient = SupabaseClient<Database>;

/**
 * Acts as the logged-in user, so RLS applies to every query.
 * Create one per request: sharing it would mix up users' sessions.
 */
export async function createClient(): Promise<DatabaseClient> {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    env.SUPABASE_URL,
    env.SUPABASE_PUBLISHABLE_KEY,
    {
      cookieOptions: sessionCookieOptions,
      global: { fetch: createAuthFetch(await headers()) },
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Server Components cannot set cookies. The proxy has already
            // refreshed the session by then, so nothing is lost.
          }
        },
      },
    },
  );
}
