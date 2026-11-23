export interface NavItem {
  readonly label: string;
  readonly href: string;
}

/**
 * قائمة مؤقتة للمراجعة البصرية فقط.
 * في المرحلة 3 تُستبدل بالأقسام المنشورة من جدول categories.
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
