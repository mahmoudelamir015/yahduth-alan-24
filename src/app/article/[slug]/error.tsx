"use client";

import Link from "next/link";
import { useEffect } from "react";

/**
 * حدود الخطأ لصفحة المقال: أي استثناء في العميل (متصفح قديم، إضافة حجب،
 * فشل hydration) يعرض رسالة عربية وزر إعادة محاولة بدل شاشة بيضاء فاضية.
 */
export default function ArticleError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[article] client error:", error);
  }, [error]);

  return (
    <main id="main" className="container-site py-16">
      <div className="mx-auto max-w-xl rounded-xl border border-border bg-card p-6 text-center">
        <h1 className="font-heading text-2xl font-extrabold text-foreground">تعذّر عرض المقال</h1>
        <p className="mt-3 leading-7 text-muted-foreground">
          حصل خطأ غير متوقع أثناء تحميل الصفحة. جرّب إعادة المحاولة، ولو استمرت المشكلة ارجع للرئيسية وافتح المقال تاني.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button type="button" onClick={reset} className="rounded-lg bg-primary px-5 py-2.5 font-bold text-primary-foreground">
            إعادة المحاولة
          </button>
          <Link href="/" className="rounded-lg border border-border px-5 py-2.5 font-bold text-foreground">
            الرئيسية
          </Link>
        </div>
      </div>
    </main>
  );
}
