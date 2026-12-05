import { siteConfig } from "@/config/site";

/**
 * Service Worker — بيتولّد على السيرفر عشان رقم الإصدار يتغيّر مع كل نشر
 * (VERCEL_GIT_COMMIT_SHA)، فالنسخة القديمة بتتمسح تلقائياً ومفيش كاش قديم بيفضل.
 *
 * الاستراتيجية:
 *   • الصفحات: الشبكة أولاً — يعني الخبر الجديد بيوصل فوراً، والكاش بديل بس لو النت قطع.
 *   • /api/*: الشبكة فقط، مفيش كاش خالص.
 *   • الملفات الثابتة والخطوط: الكاش أولاً (أسماؤها فيها hash فمفيش خطر).
 *   • لو الصفحة مش متاحة والنت قطع: صفحة /offline.
 */
export const dynamic = "force-static";

export function GET(): Response {
  const version = (process.env["VERCEL_GIT_COMMIT_SHA"] ?? "dev").slice(0, 10);
  const source = `/* ${siteConfig.name} — نبض اليوم PWA (v${version}) */
const VERSION = ${JSON.stringify(version)};
const STATIC_CACHE = "yahduth-static-" + VERSION;
const PAGES_CACHE = "yahduth-pages-" + VERSION;
const OFFLINE_URL = "/offline";

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      try {
        const cache = await caches.open(PAGES_CACHE);
        await cache.add(new Request(OFFLINE_URL, { cache: "reload" }));
      } catch (error) {
        /* الصفحة البديلة مش حرجة — التثبيت يكمل */
      }
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((key) => key !== STATIC_CACHE && key !== PAGES_CACHE).map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

function isStaticAsset(url) {
  return (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname.startsWith("/brand/") ||
    url.pathname.startsWith("/data/nabd/") ||
    /\\.(?:css|js|mjs|woff2?|ttf|png|jpe?g|webp|avif|svg|ico)$/.test(url.pathname)
  );
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/") || url.pathname === "/sw.js") return;

  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          if (response && response.ok) {
            const cache = await caches.open(PAGES_CACHE);
            cache.put(request, response.clone());
          }
          return response;
        } catch (error) {
          const cache = await caches.open(PAGES_CACHE);
          const cached = await cache.match(request);
          if (cached) return cached;
          const offline = await cache.match(OFFLINE_URL);
          if (offline) return offline;
          return new Response("offline", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
        }
      })(),
    );
    return;
  }

  if (isStaticAsset(url)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(STATIC_CACHE);
        const cached = await cache.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        if (response && response.ok) cache.put(request, response.clone());
        return response;
      })(),
    );
  }
});
`;
  return new Response(source, {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "public, max-age=0, must-revalidate",
      "Service-Worker-Allowed": "/",
    },
  });
}
