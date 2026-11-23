"use client";

import { X } from "lucide-react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";

export interface TickerItem {
  readonly id: string;
  readonly title: string;
  readonly href: string;
}

function Ticker({ items, onClose }: { items: readonly TickerItem[]; onClose: () => void }) {
  return (
    <div className="breaking-ticker border-t border-border">
      <div className="container-site flex min-w-0 items-center gap-3 py-2 text-sm text-foreground">
        <span className="shrink-0 rounded-sm bg-primary px-2.5 py-1 font-heading text-xs font-extrabold text-primary-foreground">عاجل</span>
        <div className="min-w-0 flex-1 overflow-hidden">
          <ul className="ticker-track flex w-max gap-10 whitespace-nowrap" aria-live="off">
            {[...items, ...items].map((item, index) => (
              <li key={`${item.id}-${index}`}>
                <Link href={item.href} className="text-foreground/90 transition-colors hover:text-primary">
                  {item.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <button
          type="button"
          aria-label="إغلاق شريط الأخبار العاجلة"
          onClick={onClose}
          className="shrink-0 rounded p-1 text-muted-foreground transition-colors hover:bg-black/5 hover:text-foreground"
        >
          <X size={18} />
        </button>
      </div>
    </div>
  );
}

/**
 * شريط الأخبار العاجلة.
 * - يظهر فقط في الصفحة الرئيسية (/)، وليس في كل صفحات الموقع.
 * - لا يُرسم إطلاقاً لو مفيش خبر عاجل (مفيش شريط فاضي).
 * - يقبل الإغلاق من الزائر ويخرج من الدوم نهائياً في نفس الجلسة.
 */
export function BreakingTicker({ items }: { items: readonly TickerItem[] }) {
  const pathname = usePathname();
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    setClosed(sessionStorage.getItem("breaking-ticker-closed") === "1");
  }, []);

  if (pathname !== "/" || items.length === 0) return null;
  if (closed) return null;

  return (
    <Ticker
      items={items}
      onClose={() => {
        sessionStorage.setItem("breaking-ticker-closed", "1");
        setClosed(true);
      }}
    />
  );
}
