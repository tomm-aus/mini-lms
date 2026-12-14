import "server-only";
import { z } from "zod";

const envSchema = z.object({
  SUPABASE_URL: z.url(),
  SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
});

/** Parsed once, so a missing variable fails at startup and not mid-request. */
export const env = envSchema.parse(process.env);
