import { NextResponse } from "next/server";
import { latest } from "@/lib/news";

export const dynamic = "force-dynamic";

/**
 * تشخيص سريع للإنتاج (بدون كشف أي سر):
 *   - هل متغيرات Supabase موجودة وقت التشغيل؟
 *   - هل الاتصال ناجح وكم مقال منشور راجع؟
 * استخدمه بعد الـ Redeploy على Vercel: /api/health
 */
export async function GET() {
  const url = process.env["NEXT_PUBLIC_SUPABASE_URL"];
  const key = process.env["NEXT_PUBLIC_SUPABASE_ANON_KEY"];

  if (!url || !key) {
    return NextResponse.json(
      {
        ok: false,
        reason: "missing_env",
        message: "NEXT_PUBLIC_SUPABASE_URL أو NEXT_PUBLIC_SUPABASE_ANON_KEY غير موجودين في بيئة التشغيل على Vercel.",
        hasUrl: Boolean(url),
        hasKey: Boolean(key),
      },
      { status: 500 },
    );
  }

  const articles = await latest(1);
  return NextResponse.json({
    ok: articles.length > 0,
    reason: articles.length > 0 ? "ok" : "no_published_articles",
    supabaseHost: url.replace(/^https?:\/\//, ""),
    publishedArticlesSample: articles.length,
  });
}
