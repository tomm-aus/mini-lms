import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";

/**
 * Git does not keep this file. Supabase loads it into the functions when
 * Supabase starts.
 */
export const GATEWAY_ENV_FILE = "supabase/functions/.env";

export function readGatewaySecret(): string {
  const secret = parseEnv(
    readFileSync(GATEWAY_ENV_FILE, "utf8"),
  ).AUTH_GATEWAY_SECRET;
  if (!secret) throw new Error(`No AUTH_GATEWAY_SECRET in ${GATEWAY_ENV_FILE}`);
  return secret;
}
