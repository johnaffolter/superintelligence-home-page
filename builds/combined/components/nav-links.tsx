"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { primaryRouteForPath, ROUTES, type RouteId } from "@/lib/route-experience";

export function NavLinks({ items }: { items: readonly RouteId[] }) {
  const pathname = usePathname();
  const current = primaryRouteForPath(pathname);
  return (
    <>
      {items.map((id) => {
        const item = ROUTES[id];
        return (
          <Link
            key={id}
            href={item.path}
            className="nav-link"
            aria-current={pathname === item.path ? "page" : current === id ? "location" : undefined}
          >
            {item.label}
          </Link>
        );
      })}
    </>
  );
}
