"use client";

import { useEffect } from "react";

/**
 * آخر خط دفاع: بيغطي الأخطاء اللي بتحصل في الـ root layout نفسه (اللي error.tsx
 * مش بيقدر يلتقطها) — وبيعرض صفحة بسيطة بدل شاشة بيضاء.
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[app] root error:", error);
  }, [error]);

  return (
    <html lang="ar" dir="rtl">
      <body style={{ margin: 0, fontFamily: "Tahoma, system-ui, sans-serif", background: "#ffffff", color: "#0f1729" }}>
        <main style={{ maxWidth: 560, margin: "0 auto", padding: "64px 20px", textAlign: "center" }}>
          <h1 style={{ fontSize: 24, fontWeight: 800 }}>حصل خطأ غير متوقع</h1>
          <p style={{ marginTop: 12, lineHeight: 1.9, color: "#4b5563" }}>جرّب تحديث الصفحة، ولو المشكلة استمرت كلمنا من صفحة اتصل بنا.</p>
          <button
            type="button"
            onClick={reset}
            style={{ marginTop: 24, padding: "10px 20px", borderRadius: 8, border: 0, background: "#fb133a", color: "#fff", fontWeight: 700, cursor: "pointer" }}
          >
            إعادة المحاولة
          </button>
        </main>
      </body>
    </html>
  );
}
