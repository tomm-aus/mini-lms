import { NextResponse } from "next/server";
import { loginSchema } from "@/features/auth/schemas";
import { mapAuthError } from "@/features/auth/server/map-auth-error";
import { apiRoute } from "@/lib/api/api-route";
import { parseJson } from "@/lib/api/parse";
import { retryWhenRateLimited } from "@/lib/supabase/auth-availability";
import { createClient } from "@/lib/supabase/server";

export const POST = apiRoute(async (request) => {
  const credentials = await parseJson(request, loginSchema);
  const supabase = await createClient();
  const { data, error } = await retryWhenRateLimited(() =>
    supabase.auth.signInWithPassword(credentials),
  );
  if (error) throw mapAuthError(error);

  return NextResponse.json({ data: { id: data.user.id } });
});
