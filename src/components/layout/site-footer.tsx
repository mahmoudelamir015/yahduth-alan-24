import Link from "next/link";
import { footerNav } from "@/config/nav";

export function SiteFooter() {
  return (
    <footer className="site-footer mt-12 border-t border-border bg-[#fdfbf7]">
      <div className="container-site flex flex-col items-center justify-between gap-4 py-6 text-sm text-muted-foreground md:flex-row">
        <nav aria-label="صفحات الموقع" className="flex flex-wrap justify-center gap-x-5 gap-y-2">
          {footerNav.map((item) => (
            <Link key={item.href} href={item.href} className="transition-colors hover:text-primary">
              {item.label}
            </Link>
          ))}
        </nav>
        <p className="text-center md:text-start">© يحدث الآن 24 — جميع الحقوق محفوظة.</p>
      </div>
    </footer>
  );
}
