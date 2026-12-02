import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";

/**
 * POST /api/revalidate
 *
 * On-Demand Revalidation لموقع Yahduth Al-An 24.
 *   • يستدعيها الـ control panel لما يحصل publish/update/delete/archive لأي مقال أو قسم.
 *   • الموقع العام لازم يتحدث في نفس اللحظة (مش بعد 60 ثانية).
 *   • محمي بـ REVALIDATION_SECRET (نفس القيمة عند الموقع ولوحة التحكم).
 *
 * الاستخدام:
 *   curl -X POST https://site.example/api/revalidate \
 *     -H "Authorization: Bearer <REVALIDATION_SECRET>" \
 *     -H "Content-Type: application/json" \
 *     -d '{ "paths": ["/", "/article/my-slug"], "tags": ["articles"] }'
 *
 * Authorization: لازم يكون "Bearer <secret>" متطابق 100% مع process.env.REVALIDATION_SECRET.
 * - لو الـ secret مش موجود في البيئة → 503 (السيرفر لسه ما اتهيّأش).
 * - لو الـ secret غلط → 401 (بدون إفصاح بأي تفصيلة إضافية).
 * - لو الـ body فاضي أو الـ paths/tags مصفوفات فاضية → 400.
 */
export async function POST(request: Request) {
  const expected = process.env["REVALIDATION_SECRET"] ?? "";
  if (!expected) {
    return NextResponse.json({ error: "REVALIDATION_SECRET غير مُعرَّف على السيرفر" }, { status: 503 });
  }

  const header = request.headers.get("authorization") ?? "";
  const provided = header.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : "";
  // مقارنة بطول ثابت (timing-safe) عشان مانكّشفش تفاوت في الطول.
  if (!provided || provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as
    | { paths?: unknown; tags?: unknown; slug?: unknown }
    | null;
  if (!body) return NextResponse.json({ error: "بيانات الطلب غير صالحة." }, { status: 400 });

  const paths = Array.isArray(body.paths)
    ? body.paths.filter((item): item is string => typeof item === "string" && item.length > 0)
    : [];
  const tags = Array.isArray(body.tags)
    ? body.tags.filter((item): item is string => typeof item === "string" && item.length > 0)
    : [];
  const slug = typeof body.slug === "string" && body.slug.length > 0 ? body.slug : null;

  if (paths.length === 0 && tags.length === 0 && !slug) {
    return NextResponse.json({ error: "مرّر paths أو tags أو slug." }, { status: 400 });
  }

  // اشتقاق المسارات تلقائياً من slug لو الـ client بعته بشكل مختصر.
  const resolvedPaths = new Set<string>(paths);
  if (slug) {
    resolvedPaths.add("/");
    resolvedPaths.add(`/article/${slug}`);
  }

  const revalidatedPaths: string[] = [];
  const revalidatedTags: string[] = [];
  for (const path of resolvedPaths) {
    revalidatePath(path);
    revalidatedPaths.push(path);
  }
  for (const tag of tags) {
    revalidateTag(tag);
    revalidatedTags.push(tag);
  }

  return NextResponse.json(
    {
      ok: true,
      revalidated: { paths: revalidatedPaths, tags: revalidatedTags, slug: slug ?? undefined },
    },
    { status: 200 },
  );
}

/**
 * مقارنة بطول ثابت (constant-time) لتفادي timing attacks على فحص الـ secret.
 * التنفيذ يدوي لأن crypto.timingSafeEqual مش متاح على Edge runtime افتراضياً
 * في كل الإصدارات، والـ secret قصير فما فيش فرق ملموس، بس الفكرة واضحة.
 */
function timingSafeEqual(a: string, b: string): boolean {
  let result = 0;
  for (let i = 0; i < a.length; i += 1) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}
