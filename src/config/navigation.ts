import { Permission } from "@/lib/auth/permissions";

export interface NavItem {
  href: string;
  label: string;
  /**
   * Who sees the link. This only hides it: the page and the API check the
   * permission themselves.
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
