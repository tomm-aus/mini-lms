import type { NavItem } from "@/config/navigation";
import { NavLink } from "./nav-link";

interface MainNavProps {
  links: NavItem[];
}

export function MainNav({ links }: MainNavProps) {
  if (links.length === 0) return null;

  return (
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
  );
}
