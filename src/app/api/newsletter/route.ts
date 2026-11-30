import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  const body = await request.json().catch(() => null) as { email?: string } | null;
  const email = body?.email?.trim().toLowerCase() ?? "";
  if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    return NextResponse.json({ error: "أدخل بريدًا إلكترونيًا صحيحًا." }, { status: 400 });
  }
  if (!supabase) return NextResponse.json({ error: "خدمة النشرة غير متاحة مؤقتًا." }, { status: 503 });

  const { error } = await supabase.from("newsletter_subscribers").insert({ email, status: "subscribed" });
  if (error && error.code !== "23505") return NextResponse.json({ error: "تعذر تسجيل الاشتراك. حاول لاحقًا." }, { status: 503 });
  return NextResponse.json({ ok: true });
}