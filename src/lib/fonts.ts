import localFont from "next/font/local";

/**
 * الخطوط محلية (src/assets/fonts) مولّدة بـ `pnpm fonts` من Google Fonts.
 * السبب: next/font/google بيحتاج إنترنت وقت البناء؛ الملفات هنا مضمّنة في الريبو.
 * Tajawal للنصوص + Cairo للعناوين.
 *
 * ملاحظة: Cairo في Google Fonts ملفه متغير (variable font) فبيغطي كل الأوزان من 200 إلى 1000
 * رغم إنه بيتحمّل كوجه 400؛ عشان كده بنعلن نطاق الوزن كامل.
 */
export const tajawal = localFont({
  src: [
    { path: "../assets/fonts/tajawal-400-Iura6YBj_oCad4k1nzSBC45I.woff2", weight: "400", style: "normal" },
    { path: "../assets/fonts/tajawal-500-Iurf6YBj_oCad4k1l8KiHrRpiYlJ.woff2", weight: "500", style: "normal" },
    { path: "../assets/fonts/tajawal-700-Iurf6YBj_oCad4k1l4qkHrRpiYlJ.woff2", weight: "700", style: "normal" },
    { path: "../assets/fonts/tajawal-800-Iurf6YBj_oCad4k1l5anHrRpiYlJ.woff2", weight: "800", style: "normal" },
    { path: "../assets/fonts/tajawal-400-Iura6YBj_oCad4k1nzGBCw.woff2", weight: "400", style: "normal" },
    { path: "../assets/fonts/tajawal-700-Iurf6YBj_oCad4k1l4qkHrFpiQ.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-tajawal",
  display: "swap",
  fallback: ["system-ui", "Segoe UI", "Tahoma", "sans-serif"],
  adjustFontFallback: false,
});

export const cairo = localFont({
  src: [
    { path: "../assets/fonts/cairo-400-SLXVc1nY6HkvangtZmpQdkhzfH5lkSscQyyS4J0.woff2", weight: "200 1000", style: "normal" },
    { path: "../assets/fonts/cairo-400-SLXVc1nY6HkvangtZmpQdkhzfH5lkSscSCyS4J0.woff2", weight: "200 1000", style: "normal" },
    { path: "../assets/fonts/cairo-400-SLXVc1nY6HkvangtZmpQdkhzfH5lkSscRiyS.woff2", weight: "200 1000", style: "normal" },
  ],
  variable: "--font-cairo",
  display: "swap",
  fallback: ["Tahoma", "system-ui", "sans-serif"],
  adjustFontFallback: false,
});
