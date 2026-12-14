import { UserMenu } from "@/features/auth/components/user-menu";
import {
  hasPermission,
  type CurrentUser,
  type Permission,
} from "@/lib/auth/permissions";
import { Logo } from "./logo";
import { NavLink } from "./nav-link";

interface NavItem {
  href: string;
  label: string;
  permission: Permission;
}

const LINKS: NavItem[] = [
  {
    href: "/dashboard",
    label: "My consultations",
    permission: "consultations.manage_own",
  },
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
  const links = LINKS.filter((link) => hasPermission(user, link.permission));

  return (
    <header className="border-b bg-card">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6 sm:py-4">
        <Logo />
        <nav
          aria-label="Main"
          className="flex gap-1 text-sm max-sm:order-last max-sm:w-full"
        >
          {links.map(({ href, label }) => (
            <NavLink key={href} href={href}>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto">
          <UserMenu
            name={`${user.firstName} ${user.lastName}`.trim()}
            email={user.email}
          />
        </div>
      </div>
    </header>
  );
}
