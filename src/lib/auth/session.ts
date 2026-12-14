import "server-only";
import { cache } from "react";
import { z } from "zod";
import { isAuthUnavailable } from "@/lib/supabase/auth-availability";
import { createClient, type DatabaseClient } from "@/lib/supabase/server";
import type { CurrentUser } from "./permissions";

/** Raised by my_permissions, such as after logging out. */
const SESSION_ENDED = "LMS03";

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
  const { data, error } = await supabase.auth.getClaims();
  if (isAuthUnavailable(error)) throw error;
  if (!data) return null;

  const permissions = await supabase.rpc("my_permissions");
  if (permissions.error?.code === SESSION_ENDED) return null;
  if (permissions.error) throw permissions.error;

  const { sub: id, email = "", user_metadata: metadata } = data.claims;
  const user = {
    id,
    email,
    ...readName(metadata),
    permissions: permissions.data,
  };
  return { supabase, user };
});

// Users control their own metadata, so it may be missing or the wrong type.
const displayName = z.string().max(100).catch("");
const nameMetadataSchema = z
  .object({ first_name: displayName, last_name: displayName })
  .catch({ first_name: "", last_name: "" });

function readName(metadata: unknown) {
  const { first_name, last_name } = nameMetadataSchema.parse(metadata);
  return { firstName: first_name, lastName: last_name };
}
