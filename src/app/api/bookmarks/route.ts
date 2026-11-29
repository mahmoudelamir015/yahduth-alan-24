import { NextResponse } from "next/server";
import { supabaseBrowserSession } from "@/lib/supabase-server";

export async function GET() {
  const supabase = await supabaseBrowserSession();
  if (!supabase) return NextResponse.json({ error: "إعدادات Supabase غير مكتملة" }, { status: 500 });
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "يجب تسجيل الدخول لحفظ المقالات" }, { status: 401 });
  const { data, error } = await supabase
    .from("article_bookmarks")
    .select("article_id,created_at,articles(id,slug,title,excerpt,cover_image_url,cover_image_alt,published_at,status)")
    .eq("user_id", user.id)
    .eq("articles.status", "published")
    .order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ bookmarks: data ?? [] });
}

export async function POST(request: Request) {
  const supabase = await supabaseBrowserSession();
  if (!supabase) return NextResponse.json({ error: "إعدادات Supabase غير مكتملة" }, { status: 500 });
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "يجب تسجيل الدخول لحفظ المقالات" }, { status: 401 });
  const body = await request.json().catch(() => null) as { articleId?: string } | null;
  if (!body?.articleId) return NextResponse.json({ error: "معرف المقال مطلوب" }, { status: 400 });
  const { error } = await supabase.from("article_bookmarks").upsert({ user_id: user.id, article_id: body.articleId }, { onConflict: "user_id,article_id" });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const supabase = await supabaseBrowserSession();
  if (!supabase) return NextResponse.json({ error: "إعدادات Supabase غير مكتملة" }, { status: 500 });
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "يجب تسجيل الدخول لحفظ المقالات" }, { status: 401 });
  const body = await request.json().catch(() => null) as { articleId?: string } | null;
  if (!body?.articleId) return NextResponse.json({ error: "معرف المقال مطلوب" }, { status: 400 });
  const { error } = await supabase.from("article_bookmarks").delete().eq("user_id", user.id).eq("article_id", body.articleId);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
