import { Permission } from "@/lib/auth/permissions";

export interface NavItem {
  href: string;
  label: string;
  /**
   * Tells who sees the link. This only hides the link. The page and the API
   * also check the permission.
   */
  permission: Permission;
}

export const MAIN_LINKS: NavItem[] = [
  {
    href: "/dashboard",
    label: "My consultations",
    permission: Permission.ManageOwnConsultations,
  },
];

export const ADMIN_LINKS: NavItem[] = [
  {
    href: "/admin/consultations",
    label: "All consultations",
    permission: Permission.ReadAllConsultations,
  },
];
