import "server-only";
import { redirect } from "next/navigation";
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

/** For pages: sends users home, which picks an area they can use. */
export async function requirePagePermission(
  permission: Permission,
): Promise<CurrentUser> {
  const { user } = await requirePageUser();
  if (!hasPermission(user, permission)) redirect("/");
  return user;
}
