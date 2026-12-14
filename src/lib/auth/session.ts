import "server-only";
import { cache } from "react";
import { createClient, type DatabaseClient } from "@/lib/supabase/server";
import type { CurrentUser } from "./permissions";

export interface Session {
  supabase: DatabaseClient;
  user: CurrentUser;
}

/**
 * getClaims verifies the token's signature. getSession does not, so it must
 * never be used on the server. Cached so a layout and page share one lookup.
 */
export const getCurrentSession = cache(async (): Promise<Session | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data) return null;

  const permissions = await supabase.rpc("my_permissions");
  if (permissions.error) throw permissions.error;

  const { sub: id, email = "" } = data.claims;
  return { supabase, user: { id, email, permissions: permissions.data } };
});
