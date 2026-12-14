"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

interface NavLinkProps {
  href: string;
  children: ReactNode;
}

export function NavLink({ href, children }: NavLinkProps) {
  const isCurrent = usePathname() === href;

  return (
    <Link
      href={href}
      aria-current={isCurrent ? "page" : undefined}
      className="rounded-full px-4 py-2 font-medium hover:bg-secondary aria-[current=page]:bg-secondary aria-[current=page]:text-primary"
    >
      {children}
    </Link>
  );
}
