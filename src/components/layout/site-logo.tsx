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
      <Image
        src={logoUrl || "/brand/logo-cutout.png"}
        alt={`شعار ${siteConfig.name}، ${siteConfig.kind}`}
        width={1360}
        height={768}
        priority
        unoptimized
        sizes="(min-width: 768px) 192px, 144px"
        className="h-auto w-36 mix-blend-multiply md:w-48"
      />
    </Link>
  );
}
