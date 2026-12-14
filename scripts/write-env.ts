import { writeFileSync } from "node:fs";
import { readGatewaySecret } from "./gateway-secret.ts";
import { readSupabaseStatus } from "./supabase-status.ts";

writeFileSync(
  ".env.local",
  [
    `SUPABASE_URL=${readSupabaseStatus("API_URL")}`,
    `SUPABASE_PUBLISHABLE_KEY=${readSupabaseStatus("PUBLISHABLE_KEY")}`,
    `AUTH_GATEWAY_SECRET=${readGatewaySecret()}`,
    "",
  ].join("\n"),
);

console.log("Wrote .env.local");
