import "server-only";
import { z } from "zod";

const envSchema = z.object({
  SUPABASE_URL: z.url(),
  SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
  /** Shared with the auth-gateway function. Gives no access to data. */
  AUTH_GATEWAY_SECRET: z.union([z.literal(""), z.string().min(32)]).optional(),
});

/** Parsed once, so a missing variable fails at startup and not mid-request. */
export const env = envSchema.parse(process.env);
