/** Must match the rows in the permissions table. */
export type Permission = "consultations.manage_own" | "consultations.read_all";

export interface CurrentUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  permissions: string[];
}

export function hasPermission(
  user: CurrentUser,
  permission: Permission,
): boolean {
  return user.permissions.includes(permission);
}
