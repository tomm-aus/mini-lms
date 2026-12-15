/**
 * Runs one time when the server starts. Thus the server validates the
 * environment before the first request.
 */
export async function register() {
  await import("@/lib/env");
}
