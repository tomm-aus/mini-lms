import "server-only";
import { isIP } from "node:net";
import { env } from "@/lib/env";

const AUTH_URL = `${env.SUPABASE_URL}/auth/v1`;
const GATEWAY_URL = `${env.SUPABASE_URL}/functions/v1/auth-gateway`;
const RATE_LIMITED_PATHS = ["/signup", "/token"];

/**
 * Sends signup, login and refresh through the auth-gateway function, with the
 * IP of the user. All other requests go directly to Supabase. Without a secret,
 * all requests go directly to Supabase. Thus the secret is also an off switch.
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
    // A wrong secret is an error in our configuration. The error makes it an
    // outage. Thus users stay logged in.
    if (response.status === 403) throw new Error("Auth gateway refused us");
    return response;
  };
}

/**
 * Our load balancer adds the last address. The caller can add false addresses
 * before it to avoid the limit.
 */
function readUserIp(headers: Headers): string | undefined {
  const last = headers.get("x-forwarded-for")?.split(",").at(-1)?.trim();
  return last && isIP(last) ? last : undefined;
}
