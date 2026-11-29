import { NextResponse } from "next/server";
import { guardDiagnosticEndpoint } from "@/lib/diagnostic-guard";
import { supabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * تشخيص لماذا الصفحة الرئيسية فاضية (بدون كشف أي سر):
 *   - هل الاتصال بـ Supabase ناجح؟
 *   - كم مقال published؟ وكم منهم published_at <= now()؟
 *   - كم مقال is_breaking؟
 * استخدمه بعد الـ Redeploy على Vercel: /api/health
 *
 * الحماية: Development مفتوح؛ Production يحتاج DIAGNOSE_TOKEN (هيدر/بيرر/كويري).
 */
export async function GET(request: Request) {
  const guard = guardDiagnosticEndpoint(request);
  if (!guard.allowed) return guard.response;

  if (!supabase) {
    return NextResponse.json({ ok: false, reason: "missing_env", message: "NEXT_PUBLIC_SUPABASE_URL أو ANON_KEY غير موجودين في بيئة التشغيل." }, { status: 500 });
  }

  const [{ count: total, error: totalError }, { count: publishedCount, error: publishedError }, { count: readyCount }, { count: breakingCount }] = await Promise.all([
    supabase.from("articles").select("id", { count: "exact", head: true }),
    supabase.from("articles").select("id", { count: "exact", head: true }).eq("status", "published"),
    supabase.from("articles").select("id", { count: "exact", head: true }).eq("status", "published").lte("published_at", new Date().toISOString()),
    supabase.from("articles").select("id", { count: "exact", head: true }).eq("status", "published").eq("is_breaking", true),
  ]);

  return NextResponse.json({
    ok: (readyCount ?? 0) > 0,
    reason: (readyCount ?? 0) > 0 ? "ok" : "no_published_articles_visible",
    total: total ?? 0,
    published: publishedCount ?? 0,
    publishedAndDue: readyCount ?? 0,
    breaking: breakingCount ?? 0,
    errors: { total: totalError?.message ?? null, published: publishedError?.message ?? null },
    serverNow: new Date().toISOString(),
  });
}
