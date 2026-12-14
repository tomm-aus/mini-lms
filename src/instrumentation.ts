/** Runs once at server start. Loading env validates it before any request. */
export async function register() {
  await import("@/lib/env");
}
