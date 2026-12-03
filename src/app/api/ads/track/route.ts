import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

/**
 * POST /api/ads/track — تسجيل مشاهدة أو نقرة إعلان.
 *
 * الجسم المسموح: { id, kind } وبس. الأرقام مش بتيجي من المتصفح أبداً:
 *   • بصمة الزائر بتتحسب هنا من IP + User-Agent + سر السيرفر.
 *   • الدالة record_ad_event في قاعدة البيانات بتسجّل الحدث مرة واحدة لكل زائر
 *     في نافذة زمنية (6 ساعات للمشاهدة، ساعة للنقرة) وبعدها بتزوّد العدّاد.
 *   • فيه سقف أحداث لكل إعلان في النافذة عشان البوتات ما تضخّمش الأرقام.
 *
 * أي فشل بيرجع 200 بـ ok=false — التتبّع مش حرج، ومش عايزين أخطاء تظهر للزائر.
 */

export const runtime = "nodejs";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  if (!supabase) return NextResponse.json({ ok: false }, { status: 503 });

  const body = (await request.json().catch(() => null)) as { id?: unknown; kind?: unknown } | null;
  const id = typeof body?.id === "string" ? body.id.trim() : "";
  const kind = body?.kind === "view" ? "view" : body?.kind === "click" ? "click" : null;
  if (!UUID_PATTERN.test(id) || !kind) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const headerList = await headers();
  const forwarded = headerList.get("x-forwarded-for") ?? "";
  const ip = forwarded.split(",")[0]?.trim() || headerList.get("x-real-ip") || "unknown";
  const agent = headerList.get("user-agent") ?? "";
  const salt = process.env["ADS_TRACK_SALT"] ?? process.env["REVALIDATION_SECRET"] ?? "yahduth24";
  const visitor = createHash("sha256").update(`${ip}|${agent}|${salt}`).digest("hex").slice(0, 32);

  const { data, error } = await supabase.rpc("record_ad_event", {
    p_ad_id: id,
    p_kind: kind,
    p_visitor: visitor,
  });

  if (error) {
    console.error("[ads] track failed:", error.message);
    return NextResponse.json({ ok: false });
  }

  return NextResponse.json({ ok: data === true });
}
