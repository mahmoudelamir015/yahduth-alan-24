import Image from "next/image";
import Link from "next/link";
import { siteConfig } from "@/config/site";

export function SiteLogo({ logoUrl }: { logoUrl?: string | null }) {
  return (
    <Link
      href="/"
      aria-label={`${siteConfig.name} — الصفحة الرئيسية`}
      className="inline-flex shrink-0 items-center rounded-md"
    >
      {/*
        WebP logo (10KB) هو الافتراضي — أسرع في التحميل وأقل استهلاكا للـ bandwidth.
        لو الـ logoUrl اتحدد من الإعدادات (URL خارجي) بنستخدمه مباشرة.
        الـ logo.webp بنمرره عبر next/image عشان نضمن proper sizing و CLS = 0.
      */}
      <Image
        src={logoUrl || "/brand/logo.webp"}
        alt={`شعار ${siteConfig.name}، ${siteConfig.kind}`}
        width={512}
        height={286}
        priority
        unoptimized={logoUrl ? true : false}
        sizes="(min-width: 768px) 192px, 144px"
        className="h-auto w-36 mix-blend-multiply md:w-48"
      />
    </Link>
  );
}
