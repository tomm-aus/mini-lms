import { NextResponse } from "next/server";
import { signupSchema } from "@/features/auth/schemas";
import { mapAuthError } from "@/features/auth/server/map-auth-error";
import { apiRoute } from "@/lib/api/api-route";
import { parseJson } from "@/lib/api/parse";
import { createClient } from "@/lib/supabase/server";

export const POST = apiRoute(async (request) => {
  const credentials = await parseJson(request, signupSchema);
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp(credentials);
  if (error) throw mapAuthError(error);

  return NextResponse.json({ data: { id: data.user?.id } }, { status: 201 });
});
