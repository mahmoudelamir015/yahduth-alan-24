import { mainNav } from "@/config/nav";
import { siteConfig } from "@/config/site";
import { BreakingTicker, type TickerItem } from "./breaking-ticker";
import { HeaderSearch } from "./header-search";
import { LiveDate } from "./live-date";
import { MainNav } from "./main-nav";
import { MobileMenu } from "./mobile-menu";
import { SiteLogo } from "./site-logo";
import { EditorialBoard } from "./editorial-board";
import type { EditorialBoard as EditorialBoardData } from "@/lib/news";

interface SiteHeaderProps {
  breaking?: readonly TickerItem[];
  searchEnabled?: boolean;
  searchPlaceholder?: string;
  logoUrl?: string | null;
  editorialBoard: EditorialBoardData;
}

export function SiteHeader({ breaking = [], searchEnabled = true, searchPlaceholder = "ابحث في الأخبار", logoUrl, editorialBoard }: SiteHeaderProps) {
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
          <MobileMenu items={mainNav} />
        </div>
      </div>

      <EditorialBoard board={editorialBoard} />

      <nav aria-label="الصفحة الرئيسية" className="hidden border-t border-border md:block">
        <div className="container-site">
          <MainNav items={mainNav} />
        </div>
      </nav>

      <BreakingTicker items={breaking} />
    </header>
  );
}
