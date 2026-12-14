import { writeFileSync } from "node:fs";
import { readSupabaseStatus } from "./supabase-status.ts";

writeFileSync(
  ".env.local",
  [
    `SUPABASE_URL=${readSupabaseStatus("API_URL")}`,
    `SUPABASE_PUBLISHABLE_KEY=${readSupabaseStatus("PUBLISHABLE_KEY")}`,
    "",
  ].join("\n"),
);

console.log("Wrote .env.local");
