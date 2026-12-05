import { siteUrl } from "@/lib/site-url";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import type { CSSProperties } from "react";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { siteConfig } from "@/config/site";
import { cairo, tajawal } from "@/lib/fonts";
import "./globals.css";
import { BackToTop } from "@/components/layout/back-to-top";
import { editorialBoardMembers, siteSettings, type Article } from "@/lib/news";
import { cachedBreaking, cachedCategories } from "@/lib/cached-news";
import { AdSlot } from "@/components/ads/ad-slot";
import { adsenseSettings, isValidPublisherId } from "@/lib/ads";
import { NabdBar } from "@/components/nabd/nabd-bar";
import { cachedNabdSettings } from "@/lib/nabd/settings";
import { InstallButton } from "@/components/pwa/install-button";
import { ServiceWorkerRegister } from "@/components/pwa/service-worker-register";
import { headers } from "next/headers";
import Script from "next/script";

async function isMaintenanceRequest(): Promise<boolean> {
  try {
    const headerList = await headers();
    return (headerList.get("x-pathname") ?? "").startsWith("/maintenance");
  } catch {
    return false;
  }
}

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: siteConfig.name, locale: siteConfig.locale, title: siteConfig.name, description: siteConfig.tagline, url: "/", images: [{ url: "/icons/icon-512.png", width: 512, height: 512 }] },
  twitter: { card: "summary", title: siteConfig.name, description: siteConfig.tagline, images: ["/icons/icon-512.png"] },
  title: { default: `${siteConfig.name} | ${siteConfig.kind}`, template: `%s | ${siteConfig.name}` },
  description: siteConfig.tagline,
  applicationName: siteConfig.name,
  // PWA: أبل بتقرأ appleWebApp وأيقونة اللمس، وباقي المتصفحات بتقرأ /manifest.webmanifest.
  appleWebApp: { capable: true, title: "يحدث الآن", statusBarStyle: "default" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  // جلب متوازي: settings + maintenance check + breaking + editorial board — كلها
  // بتطلع مع بعض بـ Promise.all بدل ما تطلع ورا بعض (وفّر ~150-300ms في الصفحة الرئيسية).
  const [settings, isMaintenanceRoute, urgentRaw, boardMembersRaw, navCategories, adsense, nabdSettings] = await Promise.all([
    siteSettings(),
    isMaintenanceRequest(),
    cachedBreaking(),
    editorialBoardMembers(),
    cachedCategories(),
    adsenseSettings(),
    // إعدادات شريط «نبض اليوم» — بتُجلب بالتوازي مع الباقي (مفيش أي تأخير إضافي).
    cachedNabdSettings(),
  ]);
  // سكربت أدسنس بيتحمّل بس لو المدير العام فعّله وحط Publisher ID صحيح.
  const adsenseClient = adsense.enabled && isValidPublisherId(adsense.publisherId) ? adsense.publisherId : null;
  // صفحة الصيانة لازم تطلع لوحدها — من غير هيدر/فوتر/شريط عاجل.
  const urgent = isMaintenanceRoute ? [] : urgentRaw;
  const boardMembers = isMaintenanceRoute ? [] : boardMembersRaw;
  const hexToHsl = (hex: string) => {
    const value = hex.replace("#", "");
    if (!/^[0-9a-f]{6}$/i.test(value)) return "351 97% 53%";
    const red = Number.parseInt(value.slice(0, 2), 16) / 255;
    const green = Number.parseInt(value.slice(2, 4), 16) / 255;
    const blue = Number.parseInt(value.slice(4, 6), 16) / 255;
    const max = Math.max(red, green, blue), min = Math.min(red, green, blue), lightness = (max + min) / 2;
    const delta = max - min;
    const saturation = delta === 0 ? 0 : delta / (1 - Math.abs(2 * lightness - 1));
    const hue = delta === 0 ? 0 : max === red ? 60 * (((green - blue) / delta) % 6) : max === green ? 60 * ((blue - red) / delta + 2) : 60 * ((red - green) / delta + 4);
    return `${Math.round((hue + 360) % 360)} ${Math.round(saturation * 100)}% ${Math.round(lightness * 100)}%`;
  };
  const themeStyle = {
    "--header-bg": settings.appearance.header_bg,
    "--primary": hexToHsl(settings.appearance.primary),
    "--ring": hexToHsl(settings.appearance.primary),
    "--breaking-bg": settings.appearance.breaking_bg,
  } as CSSProperties;
  return (
    <html lang="ar" dir="rtl" className={`${tajawal.variable} ${cairo.variable}`} style={themeStyle}>
      <body className="min-h-dvh font-body antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:z-[60] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:font-bold focus:text-primary-foreground"
        >
          انتقل إلى المحتوى
        </a>
        {!isMaintenanceRoute && (
          <SiteHeader
            breaking={settings.breaking_enabled ? urgent.map((article: Article) => ({ id: article.id, title: article.title, href: `/article/${article.slug}` })) : []}
            searchEnabled={settings.search_enabled}
            searchPlaceholder={settings.search_placeholder}
            logoUrl={settings.logo_url}
            editorialBoard={boardMembers}
            categories={navCategories}
          />
        )}
        {!isMaintenanceRoute && <NabdBar settings={nabdSettings} />}
        {!isMaintenanceRoute && <AdSlot placement="header" className="container-site pt-3" />}
        {children}
        {!isMaintenanceRoute && <AdSlot placement="footer" className="container-site pb-2" />}
        {!isMaintenanceRoute && <SiteFooter />}
        {!isMaintenanceRoute && <BackToTop />}
        {!isMaintenanceRoute && <InstallButton enabled={nabdSettings.install} />}
        <ServiceWorkerRegister />
        {!isMaintenanceRoute && adsenseClient && (
          <Script
            id="adsbygoogle-init"
            async
            strategy="afterInteractive"
            crossOrigin="anonymous"
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsenseClient}`}
          />
        )}
      </body>
    </html>
  );
}
