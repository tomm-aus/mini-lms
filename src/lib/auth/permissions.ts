/** The values must be the same as the rows in the permissions table. */
export const Permission = {
  ManageOwnConsultations: "consultations.manage_own",
  ReadAllConsultations: "consultations.read_all",
} as const;

export type Permission = (typeof Permission)[keyof typeof Permission];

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
