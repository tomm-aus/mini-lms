import { ShieldCheckIcon } from "lucide-react";
import type { NavItem } from "@/config/navigation";
import { NavLink } from "./nav-link";

interface AdminNavProps {
  links: NavItem[];
}

/**
 * A colour and a label make the admin links different from the student links.
 */
export function AdminNav({ links }: AdminNavProps) {
  if (links.length === 0) return null;

  return (
    <nav
      aria-label="Admin"
      className="flex items-center gap-2 rounded-full bg-tint-peach p-1 pl-3 text-sm max-sm:order-last max-sm:w-full"
    >
      <span className="flex items-center gap-1.5 font-semibold">
        <ShieldCheckIcon aria-hidden className="size-4" />
        Admin
      </span>
      {links.map(({ href, label }) => (
        <NavLink
          key={href}
          href={href}
          className="hover:bg-card/60 aria-[current=page]:bg-card max-sm:ml-auto"
        >
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
