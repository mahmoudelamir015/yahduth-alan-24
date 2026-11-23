"use client";

import { useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";

type Status = { kind: "idle" } | { kind: "sending" } | { kind: "ok" } | { kind: "error"; message: string };

const EMPTY = { name: "", email: "", subject: "", message: "" };

const fieldClass =
  "mt-1.5 block w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-primary";
const labelClass = "block text-sm font-bold text-foreground";

export function ContactForm() {
  const [values, setValues] = useState(EMPTY);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status.kind === "sending") return;

    const name = values.name.trim();
    const email = values.email.trim();
    const subject = values.subject.trim();
    const message = values.message.trim();

    if (!name || !email || !subject || !message) {
      setStatus({ kind: "error", message: "من فضلك املأ كل الحقول." });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setStatus({ kind: "error", message: "البريد الإلكتروني غير صالح." });
      return;
    }
    if (!supabase) {
      setStatus({ kind: "error", message: "خدمة الرسائل غير متاحة حالياً." });
      return;
    }

    setStatus({ kind: "sending" });
    const { error } = await supabase.from("contact_messages").insert({ name, email, subject, message });
    if (error) {
      setStatus({ kind: "error", message: "تعذر إرسال الرسالة، حاول مرة أخرى." });
      return;
    }
    setValues(EMPTY);
    setStatus({ kind: "ok" });
  }

  return (
    <form onSubmit={submit} noValidate className="mt-8 grid gap-4 rounded-xl border border-border bg-card p-5 md:grid-cols-2 md:p-6">
      <div>
        <label htmlFor="contact-name" className={labelClass}>الاسم</label>
        <input
          id="contact-name"
          name="name"
          autoComplete="name"
          required
          value={values.name}
          onChange={(event) => setValues((current) => ({ ...current, name: event.target.value }))}
          className={fieldClass}
        />
      </div>
      <div>
        <label htmlFor="contact-email" className={labelClass}>البريد الإلكتروني</label>
        <input
          id="contact-email"
          name="email"
          type="email"
          dir="ltr"
          autoComplete="email"
          required
          value={values.email}
          onChange={(event) => setValues((current) => ({ ...current, email: event.target.value }))}
          className={`${fieldClass} text-start`}
        />
      </div>
      <div className="md:col-span-2">
        <label htmlFor="contact-subject" className={labelClass}>الموضوع</label>
        <input
          id="contact-subject"
          name="subject"
          required
          value={values.subject}
          onChange={(event) => setValues((current) => ({ ...current, subject: event.target.value }))}
          className={fieldClass}
        />
      </div>
      <div className="md:col-span-2">
        <label htmlFor="contact-message" className={labelClass}>الرسالة</label>
        <textarea
          id="contact-message"
          name="message"
          required
          rows={6}
          value={values.message}
          onChange={(event) => setValues((current) => ({ ...current, message: event.target.value }))}
          className={`${fieldClass} min-h-32 resize-y leading-7`}
        />
      </div>
      <div className="flex flex-wrap items-center gap-4 md:col-span-2">
        <button
          type="submit"
          disabled={status.kind === "sending"}
          className="rounded-lg bg-primary px-6 py-2.5 font-heading font-bold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {status.kind === "sending" ? "جارٍ الإرسال..." : "إرسال الرسالة"}
        </button>
        <p role="status" aria-live="polite" className="text-sm">
          {status.kind === "ok" && <span className="font-bold text-emerald-700">تم إرسال رسالتك بنجاح، شكراً لتواصلك معنا.</span>}
          {status.kind === "error" && <span className="font-bold text-primary">{status.message}</span>}
        </p>
      </div>
    </form>
  );
}
