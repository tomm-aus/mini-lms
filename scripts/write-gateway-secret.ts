import { randomBytes } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";
import { GATEWAY_ENV_FILE } from "./gateway-secret.ts";

// Run this before Supabase starts. The functions read this file only at start.
if (!existsSync(GATEWAY_ENV_FILE)) {
  const secret = randomBytes(32).toString("hex");
  writeFileSync(GATEWAY_ENV_FILE, `AUTH_GATEWAY_SECRET=${secret}\n`);
  console.error(`Wrote ${GATEWAY_ENV_FILE}`);
}
