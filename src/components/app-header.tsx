import Link from "next/link";
import { LogoutButton } from "@/features/auth/components/logout-button";
import {
  hasPermission,
  type CurrentUser,
  type Permission,
} from "@/lib/auth/permissions";

interface NavLink {
  href: string;
  label: string;
  permission: Permission;
}

const LINKS: NavLink[] = [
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
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-6 py-4">
        <span className="text-lg font-extrabold tracking-tight text-primary">
          Mini LMS
        </span>
        <nav aria-label="Main" className="flex gap-4 text-sm">
          {links.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="rounded-sm py-2 font-medium hover:underline"
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-4">
          <span className="hidden text-sm text-muted-foreground sm:inline">
            {user.email}
          </span>
          <LogoutButton />
        </div>
      </div>
    </header>
  );
}
