"use client";

import { useEffect, useRef } from "react";
import type { AdPlacement } from "@/lib/ads";

/**
 * وحدة جوجل أدسنس.
 *
 * الكود بيتولّد من الـ Publisher ID اللي بيتحفظ في إعدادات الموقع (ca-pub-...)،
 * مفيش أي HTML بيتكتب بإيد المستخدم. الارتفاع محجوز مبدئياً (min-height) عشان
 * الوحدة متعملش layout shift وهي بتتحمّل.
 */

const MIN_HEIGHT: Record<AdPlacement, string> = {
  header: "min-h-[100px]",
  footer: "min-h-[100px]",
  in_article: "min-h-[250px]",
  sidebar: "min-h-[250px]",
};

export function AdSenseUnit({ publisherId, placement }: { publisherId: string; placement: AdPlacement }) {
  const pushed = useRef(false);

  useEffect(() => {
    if (pushed.current) return;
    pushed.current = true;
    try {
      const target = window as unknown as { adsbygoogle?: unknown[] };
      target.adsbygoogle = target.adsbygoogle ?? [];
      target.adsbygoogle.push({});
    } catch {
      // لو سكربت أدسنس مامتحمّلش (حجب/شبكة) الوحدة تفضل فاضية بدون أخطاء.
    }
  }, []);

  return (
    <span className={`relative block w-full overflow-hidden rounded-xl border border-border bg-muted ${MIN_HEIGHT[placement]}`}>
      <span className="absolute start-2 top-2 z-10 rounded bg-black/55 px-2 py-0.5 text-[10px] font-bold leading-5 text-white">إعلان</span>
      <ins
        className="adsbygoogle block w-full"
        data-ad-client={publisherId}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </span>
  );
}
