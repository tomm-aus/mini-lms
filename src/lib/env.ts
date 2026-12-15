import "server-only";
import { z } from "zod";

const envSchema = z.object({
  SUPABASE_URL: z.url(),
  SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
  /**
   * The auth-gateway function has the same secret. It gives no access to data.
   */
  AUTH_GATEWAY_SECRET: z.union([z.literal(""), z.string().min(32)]).optional(),
});

/**
 * The app parses this one time. Thus a missing variable causes an error at
 * start, not during a request.
 */
export const env = envSchema.parse(process.env);
