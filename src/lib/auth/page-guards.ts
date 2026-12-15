import "server-only";
import { notFound, redirect } from "next/navigation";
import {
  hasPermission,
  type CurrentUser,
  type Permission,
} from "./permissions";
import { getCurrentSession, type Session } from "./session";

/** For pages. Sends visitors who are not logged in to the login page. */
export async function requirePageUser(): Promise<Session> {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  return session;
}

/**
 * For pages. Shows a 404 if the user does not have the permission. Thus the
 * page does not show that it exists. Next.js has only an experimental way to
 * send a 403.
 */
export async function requirePagePermission(
  permission: Permission,
): Promise<CurrentUser> {
  const { user } = await requirePageUser();
  if (!hasPermission(user, permission)) notFound();
  return user;
}
