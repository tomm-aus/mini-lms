import { isAuthRetryableFetchError } from "@supabase/supabase-js";

const RETRY_DELAYS_IN_MS = [500, 1000, 2000];
const TOO_MANY_REQUESTS = 429;

type AuthResult = { error: { status?: number } | null };

/**
 * True if Supabase Auth does not answer or is over its rate limit. This error
 * is not about the user. Thus do not log the user out.
 */
export function isAuthUnavailable(error: AuthResult["error"]): boolean {
  return isAuthRetryableFetchError(error) || isRateLimited(error);
}

/**
 * Supabase accepts only approximately 30 logins or signups at the same time
 * from one IP. A higher limit does not change this. A short wait lets a full
 * class log in.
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

/**
 * Makes the wait times different. Thus the next attempts do not all arrive at
 * the same time.
 */
function addJitter(delay: number): number {
  return delay * (0.5 + Math.random());
}

function wait(delay: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, delay));
}
