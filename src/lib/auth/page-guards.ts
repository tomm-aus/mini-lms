import "server-only";
import { notFound, redirect } from "next/navigation";
import {
  hasPermission,
  type CurrentUser,
  type Permission,
} from "./permissions";
import { getCurrentSession, type Session } from "./session";

/** For pages: sends logged-out visitors to the login page. */
export async function requirePageUser(): Promise<Session> {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  return session;
}

/**
 * For pages: shows a 404 without the permission, so the page does not reveal
 * that it exists. Next.js only has an experimental way to return a 403.
 */
export async function requirePagePermission(
  permission: Permission,
): Promise<CurrentUser> {
  const { user } = await requirePageUser();
  if (!hasPermission(user, permission)) notFound();
  return user;
}
