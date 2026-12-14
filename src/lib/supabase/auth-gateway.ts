import "server-only";
import { isIP } from "node:net";
import { env } from "@/lib/env";

const AUTH_URL = `${env.SUPABASE_URL}/auth/v1`;
const GATEWAY_URL = `${env.SUPABASE_URL}/functions/v1/auth-gateway`;
const RATE_LIMITED_PATHS = ["/signup", "/token"];

/**
 * Sends signup, login and refresh through the auth-gateway function, with the
 * user's IP. Everything else goes straight to Supabase. Without a secret, so
 * does everything, which also serves as an off switch.
 */
export function createAuthFetch(requestHeaders: Headers): typeof fetch {
  const secret = env.AUTH_GATEWAY_SECRET;
  if (!secret) return fetch;

  return async (input, init) => {
    const url = String(input);
    const isRateLimited = RATE_LIMITED_PATHS.some(
      (path) => url.split("?")[0] === `${AUTH_URL}${path}`,
    );
    if (!isRateLimited) return fetch(input, init);

    const headers = new Headers(init?.headers);
    headers.set("X-Gateway-Secret", secret);
    const userIp = readUserIp(requestHeaders);
    if (userIp) headers.set("X-User-Ip", userIp);

    const gatewayUrl = url.replace(AUTH_URL, GATEWAY_URL);
    const response = await fetch(gatewayUrl, { ...init, headers });
    // A wrong secret is our mistake. Throwing makes it count as an outage, so
    // it does not log users out.
    if (response.status === 403) throw new Error("Auth gateway refused us");
    return response;
  };
}

/**
 * The last address is the one added by our own load balancer. Earlier ones
 * come from the caller, who could fake them to avoid the limit.
 */
function readUserIp(headers: Headers): string | undefined {
  const last = headers.get("x-forwarded-for")?.split(",").at(-1)?.trim();
  return last && isIP(last) ? last : undefined;
}
