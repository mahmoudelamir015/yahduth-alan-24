import { mainNav, type NavItem } from "@/config/nav";
import type { Category } from "@/lib/news";
import { siteConfig } from "@/config/site";
import { BreakingTicker, type TickerItem } from "./breaking-ticker";
import { EditorialBoard, type EditorialBoardMember } from "./editorial-board";
import { HeaderSearch } from "./header-search";
import { LiveDate } from "./live-date";
import { MainNav } from "./main-nav";
import { MobileMenu } from "./mobile-menu";
import { SiteLogo } from "./site-logo";

interface SiteHeaderProps {
  breaking?: readonly TickerItem[];
  searchEnabled?: boolean;
  searchPlaceholder?: string;
  logoUrl?: string | null;
  editorialBoard: readonly EditorialBoardMember[];
  /** الأقسام النشطة من قاعدة البيانات — لو فاضية نرجع للقائمة الثابتة. */
  categories?: readonly Category[];
}

export function SiteHeader({ breaking = [], searchEnabled = true, searchPlaceholder = "ابحث في الأخبار", logoUrl, editorialBoard, categories = [] }: SiteHeaderProps) {
  // القائمة من جدول categories (نشطة ومرتبة) — والقائمة الثابتة fallback لو القاعدة مش متاحة.
  const navItems: readonly NavItem[] =
    categories.length > 0
      ? [{ label: "الرئيسية", href: "/" }, ...categories.map((category) => ({ label: category.name, href: `/category/${category.slug}` }))]
      : mainNav;

  return (
    <header className="sticky top-0 z-50 border-b border-border" style={{ backgroundColor: "var(--header-bg)" }}>
      <div className="container-site flex items-center justify-between gap-3 py-2">
        <SiteLogo logoUrl={logoUrl} />
        <p className="hidden max-w-xs text-center font-heading text-sm font-bold leading-relaxed text-muted-foreground lg:block">
          {siteConfig.tagline}
        </p>
        <div className="hidden md:block">
          <LiveDate />
        </div>
        <div className="flex items-center gap-2">
          {searchEnabled && <HeaderSearch placeholder={searchPlaceholder} />}
          <MobileMenu items={navItems} />
        </div>
      </div>

      <EditorialBoard members={editorialBoard} />

      <nav aria-label="الصفحة الرئيسية" className="hidden border-t border-border md:block">
        <div className="container-site">
          <MainNav items={navItems} />
        </div>
      </nav>

      <BreakingTicker items={breaking} />
    </header>
  );
}
