"use client";

import { useState } from "react";

export function NewsletterSignup() {
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setNotice("");
    const form = event.currentTarget;
    const email = new FormData(form).get("email");
    try {
      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "تعذر الاشتراك.");
      form.reset();
      setNotice("تم تسجيل بريدك في النشرة.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "تعذر الاشتراك.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="flex flex-col gap-3 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between" aria-labelledby="newsletter-title">
      <div><h2 id="newsletter-title" className="font-bold text-foreground">النشرة البريدية</h2><p className="mt-1 text-sm text-muted-foreground">أهم الأخبار إلى بريدك الإلكتروني.</p></div>
      <form onSubmit={submit} className="flex w-full max-w-lg flex-col gap-2 sm:flex-row">
        <label className="sr-only" htmlFor="newsletter-email">البريد الإلكتروني</label>
        <input id="newsletter-email" name="email" type="email" required maxLength={254} placeholder="البريد الإلكتروني" className="h-11 min-w-0 flex-1 rounded-lg border border-border bg-background px-3 text-sm" />
        <button type="submit" disabled={submitting} className="h-11 rounded-lg bg-primary px-5 font-bold text-primary-foreground disabled:opacity-60">{submitting ? "جارٍ التسجيل…" : "اشترك"}</button>
      </form>
      <p role="status" aria-live="polite" className="text-sm text-muted-foreground">{notice}</p>
    </section>
  );
}