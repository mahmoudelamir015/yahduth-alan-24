import { NextResponse } from "next/server";
import { supabaseBrowserSession } from "@/lib/supabase-server";

export async function GET(request: Request) {
  const supabase = await supabaseBrowserSession();
  if (!supabase) return NextResponse.json({ saved: false });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ saved: false });
  const articleId = new URL(request.url).searchParams.get("articleId")?.trim();
  if (!articleId) return NextResponse.json({ saved: false });
  const { data } = await supabase.from("article_bookmarks").select("article_id").eq("user_id", user.id).eq("article_id", articleId).maybeSingle();
  return NextResponse.json({ saved: Boolean(data) });
}
