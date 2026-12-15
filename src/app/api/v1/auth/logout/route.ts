import { mapAuthError } from "@/features/auth/server/map-auth-error";
import { apiRoute } from "@/lib/api/api-route";
import { createClient } from "@/lib/supabase/server";

export const POST = apiRoute(async () => {
  const supabase = await createClient();
  // "local" ends only this session. The default ends the sessions on all
  // devices.
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) throw mapAuthError(error);

  return new Response(null, { status: 204 });
});
