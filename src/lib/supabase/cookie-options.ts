import type { CookieOptionsWithName } from "@supabase/ssr";

/**
 * Shared by every client that writes session cookies.
 * httpOnly keeps tokens away from page JavaScript. This is only possible
 * because the browser never talks to Supabase directly.
 */
export const sessionCookieOptions: CookieOptionsWithName = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
};
