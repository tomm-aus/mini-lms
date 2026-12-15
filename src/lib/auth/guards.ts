import "server-only";
import { ApiError } from "@/lib/api/api-error";
import { hasPermission, type Permission } from "./permissions";
import { getCurrentSession, type Session } from "./session";

/** For route handlers. Returns the session, or throws a 401. */
export async function requireUser(): Promise<Session> {
  const session = await getCurrentSession();
  if (session) return session;
  throw new ApiError(401, "unauthenticated", "Log in to continue.");
}

/**
 * For route handlers. Also throws a 403 if the user does not have the
 * permission.
 */
export async function requirePermission(
  permission: Permission,
): Promise<Session> {
  const session = await requireUser();
  if (hasPermission(session.user, permission)) return session;
  throw new ApiError(403, "forbidden", "You do not have access to this.");
}
