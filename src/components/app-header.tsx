import { UserMenu } from "@/features/auth/components/user-menu";
import {
  hasPermission,
  type CurrentUser,
  type Permission,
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
    permission: "consultations.manage_own",
  },
];

const ADMIN_LINKS: NavItem[] = [
  {
    href: "/admin/consultations",
    label: "All consultations",
    permission: "consultations.read_all",
  },
];

interface AppHeaderProps {
  user: CurrentUser;
}

export function AppHeader({ user }: AppHeaderProps) {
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
          <div className="max-sm:ml-auto">
            <UserMenu
              name={`${user.firstName} ${user.lastName}`.trim()}
              email={user.email}
            />
          </div>
        </div>
      </div>
    </header>
  );
}
