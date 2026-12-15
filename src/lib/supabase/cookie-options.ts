import type { CookieOptionsWithName } from "@supabase/ssr";

/**
 * All clients that write session cookies use these options. httpOnly keeps
 * tokens away from page JavaScript. This is possible only because the browser
 * does not connect to Supabase.
 */
export const sessionCookieOptions: CookieOptionsWithName = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
};
