import { isAuthRetryableFetchError } from "@supabase/supabase-js";

const RETRY_DELAYS_IN_MS = [500, 1000, 2000];
const TOO_MANY_REQUESTS = 429;

type AuthResult = { error: { status?: number } | null };

/**
 * True when Supabase Auth is down or over its rate limit. That says nothing
 * about the user, so they must not be treated as logged out.
 */
export function isAuthUnavailable(error: AuthResult["error"]): boolean {
  return isAuthRetryableFetchError(error) || isRateLimited(error);
}

/**
 * Supabase accepts only about 30 logins or signups at once from our server,
 * however high the limit is set. Waiting briefly lets a whole class through.
 */
export async function retryWhenRateLimited<Result extends AuthResult>(
  attempt: () => Promise<Result>,
): Promise<Result> {
  for (const delay of RETRY_DELAYS_IN_MS) {
    const result = await attempt();
    if (!isRateLimited(result.error)) return result;
    await wait(addJitter(delay));
  }
  return attempt();
}

function isRateLimited(error: AuthResult["error"]): boolean {
  return error?.status === TOO_MANY_REQUESTS;
}

/** Spreads retries out, so they do not all arrive together again. */
function addJitter(delay: number): number {
  return delay * (0.5 + Math.random());
}

function wait(delay: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, delay));
}
