"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import type { NavItem } from "@/config/nav";
import { footerNav } from "@/config/nav";
import { useDisclosure } from "@/hooks/use-disclosure";
import { MainNav } from "./main-nav";

interface MobileMenuProps {
  items: readonly NavItem[];
}

export function MobileMenu({ items }: MobileMenuProps) {
  const { open, toggle, close } = useDisclosure(true);

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-controls="mobile-nav"
        aria-label={open ? "إغلاق القائمة" : "فتح القائمة"}
        className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-border text-foreground transition-colors hover:border-primary hover:text-primary"
      >
        {open ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
      </button>

      {open && (
        <nav
          id="mobile-nav"
          aria-label="الأقسام"
          className="absolute inset-x-0 top-full border-b border-border bg-background shadow-lg shadow-black/5"
        >
          <div className="container-site py-2">
            <MainNav items={items} orientation="vertical" onNavigate={close} />
            <div className="flex flex-wrap gap-x-4 gap-y-2 border-t border-border/60 px-4 py-3">
              {footerNav.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={close}
                  className="text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        </nav>
      )}
    </div>
  );
}
