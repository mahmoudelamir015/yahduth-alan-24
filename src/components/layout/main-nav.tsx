"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavItem } from "@/config/nav";
import { cn } from "@/lib/utils";

interface MainNavProps {
  items: readonly NavItem[];
  orientation?: "horizontal" | "vertical";
  onNavigate?: () => void;
}

export function MainNav({ items, orientation = "horizontal", onNavigate }: MainNavProps) {
  const pathname = usePathname();
  const vertical = orientation === "vertical";

  return (
    <ul className={cn("flex", vertical ? "flex-col" : "items-center gap-1")}>
      {items.map((item) => {
        const active =
          item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative block px-4 py-3 font-heading text-[0.95rem] font-bold transition-colors",
                "text-foreground/80 hover:text-primary",
                active && "text-primary",
                vertical
                  ? "border-b border-border/60 text-base"
                  : "after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:origin-center after:scale-x-0 after:rounded-full after:bg-primary after:transition-transform hover:after:scale-x-100",
                !vertical && active && "after:scale-x-100",
              )}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
