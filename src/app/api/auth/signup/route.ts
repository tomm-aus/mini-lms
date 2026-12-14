import { NextResponse } from "next/server";
import { signupSchema } from "@/features/auth/schemas";
import { mapAuthError } from "@/features/auth/server/map-auth-error";
import { apiRoute } from "@/lib/api/api-route";
import { parseJson } from "@/lib/api/parse";
import { retryWhenRateLimited } from "@/lib/supabase/auth-availability";
import { createClient } from "@/lib/supabase/server";

export const POST = apiRoute(async (request) => {
  const input = await parseJson(request, signupSchema);
  const supabase = await createClient();
  const { data, error } = await retryWhenRateLimited(() =>
    supabase.auth.signUp({
      email: input.email,
      password: input.password,
      // Users can edit this metadata, so it only ever holds display details.
      options: {
        data: { first_name: input.firstName, last_name: input.lastName },
      },
    }),
  );
  if (error) throw mapAuthError(error);

  return NextResponse.json({ data: { id: data.user?.id } }, { status: 201 });
});
