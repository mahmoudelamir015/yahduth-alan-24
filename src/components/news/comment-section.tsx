"use client";

import { useState } from "react";

interface CommentPreview {
  id: string;
  authorName: string;
  content: string;
  createdAt: string;
}

export function CommentSection({ articleId, comments }: { articleId: string; comments: CommentPreview[] }) {
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setNotice("");
    const form = event.currentTarget;
    const values = new FormData(form);
    try {
      const response = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          articleId,
          authorName: values.get("authorName"),
          email: values.get("email"),
          content: values.get("content"),
          website: values.get("website"),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "تعذر إرسال التعليق.");
      form.reset();
      setNotice("وصل تعليقك، وسيظهر بعد مراجعته.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "تعذر إرسال التعليق.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mt-12 border-t border-border pt-8" aria-labelledby="comments-title">
      <h2 id="comments-title" className="section-title">التعليقات ({comments.length})</h2>
      <form onSubmit={submit} className="relative mt-5 grid gap-3 rounded-xl border border-border bg-card p-5 sm:grid-cols-2">
        <label className="grid gap-1 text-sm font-bold">الاسم<input name="authorName" required maxLength={80} className="h-11 rounded-lg border border-border bg-background px-3 font-normal" /></label>
        <label className="grid gap-1 text-sm font-bold">البريد الإلكتروني<input name="email" type="email" required maxLength={254} className="h-11 rounded-lg border border-border bg-background px-3 font-normal" /></label>
        <label className="grid gap-1 text-sm font-bold sm:col-span-2">تعليقك<textarea name="content" required minLength={3} maxLength={3000} rows={4} className="rounded-lg border border-border bg-background p-3 font-normal" /></label>
        {/*
          حقل مصيدة للبوتات: صفر حجم ومقصوص جوه الصفحة. الشكل القديم
          (absolute -left-[10000px]) كان بيوسّع منطقة التمرير في الصفحة
          لعرض 10000px، وعلى موبايل RTL كان المربع الأبيض الفاضي ده هو
          اللي بيتعرض — الشاشة البيضاء على صفحة المقال.
        */}
        <div aria-hidden="true" className="pointer-events-none absolute h-0 w-0 overflow-hidden opacity-0">
          <label htmlFor="comment-website">اتركه فارغًا</label>
          <input id="comment-website" name="website" tabIndex={-1} autoComplete="off" />
        </div>
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <button type="submit" disabled={submitting} className="rounded-lg bg-primary px-5 py-2.5 font-bold text-primary-foreground disabled:opacity-60">{submitting ? "جارٍ الإرسال…" : "إرسال التعليق"}</button>
          <p role="status" aria-live="polite" className="text-sm text-muted-foreground">{notice}</p>
        </div>
      </form>
      <div className="mt-6 space-y-4">
        {comments.map((comment) => (
          <article key={comment.id} className="border-b border-border pb-4">
            <div className="flex flex-wrap justify-between gap-2"><h3 className="font-bold">{comment.authorName}</h3><time className="text-xs text-muted-foreground" dateTime={comment.createdAt}>{new Date(comment.createdAt).toLocaleDateString("ar-EG")}</time></div>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-muted-foreground">{comment.content}</p>
          </article>
        ))}
      </div>
    </section>
  );
}