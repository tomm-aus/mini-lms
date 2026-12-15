import { execFileSync } from "node:child_process";
import { parseEnv } from "node:util";

/**
 * Reads the settings from the local Supabase. Thus no file contains the secret
 * key.
 */
export function readSupabaseStatus(key: string): string {
  const output = execFileSync("npx", ["supabase", "status", "-o", "env"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  const value = parseEnv(output)[key];
  if (!value) {
    throw new Error(`${key} not found. Run "npm run db:start" first.`);
  }
  return value;
}
