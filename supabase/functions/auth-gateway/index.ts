import { createGateway } from "./handler.ts";

// Supabase provides its own URL and keys. AUTH_GATEWAY_SECRET is ours.
const { default: secretKey } = JSON.parse(
  Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}",
);
const gatewaySecret = Deno.env.get("AUTH_GATEWAY_SECRET");
if (!secretKey || !gatewaySecret) {
  throw new Error("SUPABASE_SECRET_KEYS and AUTH_GATEWAY_SECRET are required");
}

Deno.serve(
  createGateway({
    authUrl: `${Deno.env.get("SUPABASE_URL")}/auth/v1`,
    secretKey,
    gatewaySecret,
  }),
);
