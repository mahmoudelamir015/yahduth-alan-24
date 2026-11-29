"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bookmark, Loader2, Trash2 } from "lucide-react";

interface BookmarkRow {
  article_id: string;
  created_at: string;
  articles: null | {
    id: string;
    slug: string;
    title: string;
    excerpt: string | null;
    cover_image_url: string | null;
  };
}

export const metadata = { title: "المحفوظات" };

export default function BookmarksPage() {
  const [rows, setRows] = useState<BookmarkRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/bookmarks", { cache: "no-store" });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "تعذر تحميل المحفوظات");
      setRows(body.bookmarks ?? []);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "تعذر تحميل المحفوظات");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  async function remove(articleId: string) {
    setBusy(articleId);
    try {
      const response = await fetch("/api/bookmarks", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ articleId }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "تعذر حذف المقال المحفوظ");
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "تعذر حذف المقال المحفوظ");
    } finally {
      setBusy(null);
    }
  }

  return (
    <main id="main" className="container-site max-w-4xl py-10">
      <div className="flex items-center gap-3"><Bookmark className="text-primary" /><h1 className="section-title">المحفوظات</h1></div>
      {error && <p className="mt-6 rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-bold text-red-700">{error}</p>}
      {loading ? <div className="mt-10 text-center"><Loader2 className="mx-auto animate-spin" /></div> : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {rows.map((row) => row.articles ? (
            <article key={row.article_id} className="rounded-xl border border-border bg-card p-4">
              <Link href={`/article/${row.articles.slug}`} className="block font-bold leading-8 text-foreground hover:text-primary">{row.articles.title}</Link>
              {row.articles.excerpt && <p className="mt-2 line-clamp-3 text-sm leading-7 text-muted-foreground">{row.articles.excerpt}</p>}
              <button type="button" onClick={() => void remove(row.article_id)} disabled={busy === row.article_id} className="mt-4 flex items-center gap-2 text-sm font-bold text-red-700 disabled:opacity-50"><Trash2 size={16} />حذف من المحفوظات</button>
            </article>
          ) : null)}
          {rows.length === 0 && <p className="col-span-full rounded-xl border border-border p-8 text-center text-muted-foreground">لا توجد مقالات محفوظة حاليًا.</p>}
        </div>
      )}
    </main>
  );
}
