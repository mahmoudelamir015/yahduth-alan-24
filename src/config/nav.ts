export interface NavItem {
  readonly label: string;
  readonly href: string;
}

/**
 * قائمة احتياطية فقط — القائمة الحقيقية بتيجي من جدول categories (is_active)
 * في src/lib/cached-news.ts، وبتُمرَّر للهيدر من layout.tsx. القائمة دي
 * بتُستخدم لو قاعدة البيانات مش متاحة أو مفيش أقسام نشطة.
 * صفحات "من نحن / اتصل بنا / الخصوصية / الشروط" ديناميكية وتُعرض من /pages/[slug].
 */
export const mainNav: readonly NavItem[] = [
  { label: "الرئيسية", href: "/" },
  { label: "محليات", href: "/category/local" },
  { label: "عربي ودولي", href: "/category/world" },
  { label: "اقتصاد", href: "/category/economy" },
  { label: "رياضة", href: "/category/sports" },
  { label: "فيديو", href: "/category/video" },
];

export const footerNav: readonly NavItem[] = [
  { label: "من نحن", href: "/pages/about" },
  { label: "اتصل بنا", href: "/pages/contact" },
  { label: "سياسة الخصوصية", href: "/pages/privacy" },
  { label: "شروط الاستخدام", href: "/pages/terms" },
];
