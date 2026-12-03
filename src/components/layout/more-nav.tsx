"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { NavItem } from "@/config/nav";
import { MainNav } from "./main-nav";
import { cn } from "@/lib/utils";

/**
 * شريط أقسام الديسكتوب: بيعرض أكبر عدد من الأقسام على سطر واحد، والباقي
 * جوّه قائمة «المزيد». عدد الأقسام بيكبر من لوحة التحكم، فالقائمة الثابتة
 * كانت بتتقص من بره الشاشة؛ الحل هنا إن القائمة نفسها بتتحسب على عرض الهيدر
 * الفعلي، فمفيش قسم بيتقص ولا الهيدر بيبقى سطرين.
 *
 * الموبايل مالوش علاقة: تحت md القائمة بتظهر من MobileMenu زي ما هي.
 */
export function MoreNav({ items }: { items: readonly NavItem[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLUListElement>(null);
  const moreRef = useRef<HTMLButtonElement>(null);
  const [visibleCount, setVisibleCount] = useState(items.length);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  const measure = useCallback(() => {
    const container = containerRef.current;
    const ruler = measureRef.current;
    if (!container || !ruler) return;

    // بنسيب مساحة زرار «المزيد» قبل ما نحسب الأقسام اللي هتظهر.
    const reserved = (moreRef.current?.offsetWidth ?? 96) + 8;
    const available = container.clientWidth - reserved;

    let used = 0;
    let count = 0;
    for (const item of Array.from(ruler.children) as HTMLElement[]) {
      const width = item.offsetWidth;
      if (used + width > available) break;
      used += width;
      count += 1;
    }
    setVisibleCount(Math.max(1, Math.min(count, items.length)));
  }, [items.length]);

  useEffect(() => {
    measure();
    const container = containerRef.current;
    const observer = new ResizeObserver(measure);
    if (container) observer.observe(container);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [measure]);

  // القائمة بتتقفل لما المسار يتغيّر أو المستخدم يدوس بره.
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const visible = items.slice(0, visibleCount);
  const hidden = items.slice(visibleCount);

  return (
    <div ref={containerRef} className="relative flex items-center">
      <MainNav items={visible} />

      {hidden.length > 0 && (
        <button
          ref={moreRef}
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-haspopup="true"
          className="flex items-center gap-1 px-4 py-3 font-heading text-[0.95rem] font-bold text-foreground/80 transition-colors hover:text-primary"
        >
          المزيد
          <ChevronDown size={16} className={cn("transition-transform", open && "rotate-180")} />
        </button>
      )}

      {open && hidden.length > 0 && (
        <div className="absolute end-0 top-full z-50 w-[520px] max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-white p-2 shadow-lg">
          <ul className="grid grid-cols-2 gap-1 sm:grid-cols-3">
            {hidden.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="block rounded-lg px-3 py-2 text-sm font-bold text-foreground/80 transition-colors hover:bg-slate-50 hover:text-primary"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* صف مخفي بنفس تنسيق الأقسام، بيتقاس عشان نعرف كام قسم يمشي في السطر. */}
      <div aria-hidden className="pointer-events-none invisible absolute start-0 top-0 h-0 w-0 overflow-hidden">
        <ul ref={measureRef} className="flex w-max items-center gap-1 whitespace-nowrap">
          {items.map((item) => (
            <li key={item.href}>
              <span className="block px-4 py-3 font-heading text-[0.95rem] font-bold">{item.label}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
