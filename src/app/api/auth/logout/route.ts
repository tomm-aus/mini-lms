import { mapAuthError } from "@/features/auth/server/map-auth-error";
import { apiRoute } from "@/lib/api/api-route";
import { createClient } from "@/lib/supabase/server";

export const POST = apiRoute(async () => {
  const supabase = await createClient();
  // "local" ends this session only; the default signs out every device.
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) throw mapAuthError(error);

  return new Response(null, { status: 204 });
});
