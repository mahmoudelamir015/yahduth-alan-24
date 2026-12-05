import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";

/**
 * ملف PWA — Next.js بيخدمه على /manifest.webmanifest وبيحط <link rel="manifest"> لوحده.
 * الأيقونات مولّدة من لوجو الموقع نفسه (public/icons) ومفيش أي صورة جديدة غريبة عن الهوية.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${siteConfig.name}`,
    short_name: "يحدث الآن",
    description: siteConfig.tagline,
    lang: "ar",
    dir: "rtl",
    start_url: "/",
    scope: "/",
    display: "standalone",
    theme_color: "#ffffff",
    background_color: "#ffffff",
    categories: ["news"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
