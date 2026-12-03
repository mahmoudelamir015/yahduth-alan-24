"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import type { Ad, AdPlacement } from "@/lib/ads";

/**
 * إعلان صورة أو فيديو.
 *
 * • الأبعاد محجوزة من الأول (aspect ratio ثابت لكل مكان) عشان الإعلان ميعملش
 *   layout shift لما الصورة/الفيديو تتحمّل.
 * • الفيديو: preload="none" + muted + playsInline، وبيشتغل بس لما يبان في
 *   الشاشة (IntersectionObserver) وبيقف لما يخرج — توفير بيانات على الموبايل.
 * • المشاهدة بتتسجل مرة واحدة لما 50% من الإعلان يبان. النقرة بتتسجل بـ
 *   sendBeacon قبل ما المتصفح يفتح اللينك.
 */

const RATIO: Record<AdPlacement, string> = {
  header: "aspect-[16/6] sm:aspect-[728/90]",
  footer: "aspect-[16/6] sm:aspect-[728/90]",
  in_article: "aspect-[4/3] sm:aspect-[336/280]",
  sidebar: "aspect-[6/5]",
};

function track(id: string, kind: "view" | "click") {
  try {
    const body = JSON.stringify({ id, kind });
    if (kind === "click" && typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      navigator.sendBeacon("/api/ads/track", new Blob([body], { type: "application/json" }));
      return;
    }
    void fetch("/api/ads/track", {
      method: "POST",
      body,
      headers: { "content-type": "application/json" },
      keepalive: true,
      cache: "no-store",
    }).catch(() => undefined);
  } catch {
    // التتبّع مش حرج: لو فشل، الإعلان يفضل ظاهر عادي.
  }
}

export function AdUnit({ ad }: { ad: Ad }) {
  const holder = useRef<HTMLDivElement | null>(null);
  const video = useRef<HTMLVideoElement | null>(null);
  const seen = useRef(false);

  useEffect(() => {
    const node = holder.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      if (!seen.current) {
        seen.current = true;
        track(ad.id, "view");
      }
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            if (!seen.current) {
              seen.current = true;
              track(ad.id, "view");
            }
            if (video.current) void video.current.play().catch(() => undefined);
          } else if (video.current) {
            video.current.pause();
          }
        }
      },
      { threshold: 0.5 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [ad.id]);

  const media = ad.media_url;
  if (!media) return null;

  return (
    <div ref={holder}>
      {ad.target_url ? (
        <a
          href={ad.target_url}
          target="_blank"
          rel="noopener noreferrer sponsored"
          aria-label={ad.title ?? "إعلان"}
          onClick={() => track(ad.id, "click")}
          className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          <Media ad={ad} media={media} video={video} />
        </a>
      ) : (
        <Media ad={ad} media={media} video={video} />
      )}
    </div>
  );
}

function Media({ ad, media, video }: { ad: Ad; media: string; video: React.RefObject<HTMLVideoElement | null> }) {
  return (
    <span className={`relative block w-full overflow-hidden rounded-xl border border-border bg-muted ${RATIO[ad.placement]}`}>
      {ad.type === "video" ? (
        <video
          ref={video}
          className="h-full w-full bg-black object-contain"
          src={media}
          muted
          loop
          playsInline
          preload="none"
          aria-label={ad.title ?? "إعلان"}
        />
      ) : (
        <Image
          src={media}
          alt={ad.title ?? "إعلان"}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 728px, 728px"
          className="object-cover"
        />
      )}
      <span className="absolute start-2 top-2 rounded bg-black/55 px-2 py-0.5 text-[10px] font-bold leading-5 text-white">إعلان</span>
    </span>
  );
}
