import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  const body = await request.json().catch(() => null) as {
    articleId?: string;
    authorName?: string;
    email?: string;
    content?: string;
    website?: string;
  } | null;
  if (!body) return NextResponse.json({ error: "بيانات الطلب غير صالحة." }, { status: 400 });
  if (body.website) return NextResponse.json({ ok: true });

  const articleId = body.articleId?.trim() ?? "";
  const authorName = body.authorName?.trim() ?? "";
  const email = body.email?.trim().toLowerCase() ?? "";
  const content = body.content?.trim() ?? "";
  if (!UUID_PATTERN.test(articleId) || !authorName || authorName.length > 80 || !EMAIL_PATTERN.test(email) || email.length > 254 || content.length < 3 || content.length > 3000) {
    return NextResponse.json({ error: "راجع الاسم والبريد ونص التعليق." }, { status: 400 });
  }
  if (!supabase) return NextResponse.json({ error: "خدمة التعليقات غير متاحة مؤقتًا." }, { status: 503 });

  const { error } = await supabase.from("comments").insert({ article_id: articleId, author_name: authorName, author_email: email, content, status: "pending" });
  if (error) return NextResponse.json({ error: "تعذر حفظ التعليق. حاول لاحقًا." }, { status: 503 });
  return NextResponse.json({ ok: true }, { status: 201 });
}