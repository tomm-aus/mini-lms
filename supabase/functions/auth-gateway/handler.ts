import { createHash, timingSafeEqual } from "node:crypto";

interface GatewayOptions {
  authUrl: string;
  /** This key can bypass RLS. Do not log it or send it in a response. */
  secretKey: string;
  gatewaySecret: string;
}

/**
 * The function sends only these calls. Thus the key cannot get to admin calls
 * or tables.
 */
const ALLOWED_CALLS = [
  { path: "/signup", search: "" },
  { path: "/token", search: "?grant_type=password" },
  { path: "/token", search: "?grant_type=refresh_token" },
];
const FORWARDED_RESPONSE_HEADERS = ["content-type", "x-supabase-api-version"];

/**
 * Sends signup, login and refresh to Supabase Auth with the IP of the user.
 * Thus each user has a different rate limit. Supabase accepts that IP only with
 * the secret key. The key stays here, not in the Next.js app.
 */
export function createGateway(options: GatewayOptions) {
  return async (request: Request): Promise<Response> => {
    const isTrusted = matches(
      request.headers.get("x-gateway-secret") ?? "",
      options.gatewaySecret,
    );
    if (!isTrusted) return new Response(null, { status: 403 });

    const { pathname, search } = new URL(request.url);
    const call = ALLOWED_CALLS.find(
      (allowed) =>
        pathname === `/auth-gateway${allowed.path}` &&
        search === allowed.search,
    );
    if (request.method !== "POST" || !call) {
      return new Response(null, { status: 404 });
    }

    const response = await fetch(
      `${options.authUrl}${call.path}${call.search}`,
      {
        method: "POST",
        headers: buildHeaders(request, options.secretKey),
        body: await request.text(),
      },
    );
    return new Response(await response.text(), {
      status: response.status,
      headers: pickHeaders(response.headers),
    });
  };
}

function buildHeaders(request: Request, secretKey: string): Headers {
  const headers = new Headers({
    "Content-Type": "application/json",
    apikey: secretKey,
  });
  const apiVersion = request.headers.get("x-supabase-api-version");
  if (apiVersion) headers.set("X-Supabase-Api-Version", apiVersion);
  const userIp = request.headers.get("x-user-ip");
  if (userIp) headers.set("Sb-Forwarded-For", userIp);
  return headers;
}

function pickHeaders(source: Headers): Headers {
  const headers = new Headers();
  FORWARDED_RESPONSE_HEADERS.forEach((name) => {
    const value = source.get(name);
    if (value) headers.set(name, value);
  });
  return headers;
}

/**
 * Takes the same time for all values. Thus the time does not help an attacker
 * to find the secret.
 */
function matches(value: string, expected: string): boolean {
  const hash = (text: string) => createHash("sha256").update(text).digest();
  return expected !== "" && timingSafeEqual(hash(value), hash(expected));
}
