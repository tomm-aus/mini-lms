import type { ReactNode } from "react";
import {
  hasPermission,
  type CurrentUser,
  Permission,
} from "@/lib/auth/permissions";
import { AdminNav } from "./admin-nav";
import { Logo } from "./logo";
import { MainNav } from "./main-nav";

interface NavItem {
  href: string;
  label: string;
  permission: Permission;
}

const MAIN_LINKS: NavItem[] = [
  {
    href: "/dashboard",
    label: "My consultations",
    permission: Permission.ManageOwnConsultations,
  },
];

const ADMIN_LINKS: NavItem[] = [
  {
    href: "/admin/consultations",
    label: "All consultations",
    permission: Permission.ReadAllConsultations,
  },
];

interface AppHeaderProps {
  user: CurrentUser;
  /** The account menu. */
  children: ReactNode;
}

export function AppHeader({ user, children }: AppHeaderProps) {
  const allowed = (links: NavItem[]) =>
    links.filter((link) => hasPermission(user, link.permission));

  return (
    <header className="border-b bg-card">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6 sm:py-4">
        <Logo />
        <MainNav links={allowed(MAIN_LINKS)} />
        {/* On phones the wrapper drops out, so the links can wrap to new rows. */}
        <div className="ml-auto flex items-center gap-4 max-sm:contents">
          <AdminNav links={allowed(ADMIN_LINKS)} />
          <div className="max-sm:ml-auto">{children}</div>
        </div>
      </div>
    </header>
  );
}
