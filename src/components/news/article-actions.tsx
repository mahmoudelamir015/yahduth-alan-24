"use client";

import { Bookmark, Copy, Facebook, Loader2, Moon, Twitter } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

/**
 * أدوات المقال: حفظ، مشاركة، نسخ الرابط، ووضع القراءة الليلي.
 *
 * ملاحظة مهمة: ممنوع نقرأ window أثناء الرندر (كان بيسبب اختلاف بين السيرفر
 * والعميل). الرابط بيتقرأ وقت الضغط فقط.
 */
function currentUrl(): string {
  if (typeof window === "undefined") return "";
  return window.location.href;
}

function openShare(url: string): void {
  if (typeof window === "undefined") return;
  window.open(url, "_blank", "noopener,noreferrer");
}

async function copyText(value: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      /* المتصفح رفض — بنجرّب الطريقة القديمة تحت */
    }
  }
  try {
    const area = document.createElement("textarea");
    area.value = value;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const copied = document.execCommand("copy");
    document.body.removeChild(area);
    return copied;
  } catch {
    return false;
  }
}

export function ArticleActions({ title, articleId }: { title: string; articleId: string }) {
  const [night, setNight] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    void fetch(`/api/bookmarks/status?articleId=${encodeURIComponent(articleId)}`, { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : { saved: false }))
      .then((body: { saved?: boolean }) => {
        if (active) setSaved(Boolean(body.saved));
      })
      .catch(() => {
        if (active) setSaved(false);
      });
    return () => {
      active = false;
    };
  }, [articleId]);

  const toggleBookmark = useCallback(async () => {
    setSaving(true);
    setNotice("");
    try {
      const response = await fetch("/api/bookmarks", {
        method: saved ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ articleId }),
      });
      if (response.ok) {
        setSaved((value) => !value);
        setNotice(saved ? "تم إلغاء الحفظ" : "تم حفظ المقال");
      } else {
        setNotice("تعذّر الحفظ، جرّب تاني.");
      }
    } catch {
      setNotice("تعذّر الحفظ، جرّب تاني.");
    } finally {
      setSaving(false);
    }
  }, [articleId, saved]);

  const shareText = () => `${title} ${currentUrl()}`.trim();

  return (
    <div className="flex flex-wrap items-center gap-2 lg:sticky lg:top-28 lg:flex-col lg:items-stretch">
      <button
        type="button"
        aria-label="حفظ المقال"
        aria-pressed={saved}
        onClick={() => void toggleBookmark()}
        disabled={saving}
        className={`rounded border p-2 ${saved ? "border-primary bg-primary text-white" : ""}`}
      >
        {saving ? <Loader2 size={18} className="animate-spin" /> : <Bookmark size={18} fill={saved ? "currentColor" : "none"} />}
      </button>
      <button
        type="button"
        aria-label="مشاركة على واتساب"
        onClick={() => openShare(`https://wa.me/?text=${encodeURIComponent(shareText())}`)}
        className="rounded border px-3 py-2"
      >
        واتساب
      </button>
      <button
        type="button"
        aria-label="مشاركة على فيسبوك"
        onClick={() => openShare(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(currentUrl())}`)}
        className="rounded border p-2"
      >
        <Facebook size={18} />
      </button>
      <button
        type="button"
        aria-label="مشاركة على إكس"
        onClick={() => openShare(`https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(currentUrl())}`)}
        className="rounded border p-2"
      >
        <Twitter size={18} />
      </button>
      <button
        type="button"
        aria-label="نسخ رابط المقال"
        onClick={() => {
          void copyText(currentUrl()).then((ok) => setNotice(ok ? "تم نسخ الرابط" : "تعذّر نسخ الرابط"));
        }}
        className="rounded border p-2"
      >
        <Copy size={18} />
      </button>
      <button
        type="button"
        aria-label="تبديل وضع القراءة الليلي"
        aria-pressed={night}
        onClick={() => {
          const next = !night;
          document.documentElement.dataset.readingMode = next ? "night" : "";
          setNight(next);
        }}
        className="rounded border p-2"
      >
        <Moon size={18} />
      </button>
      <p role="status" aria-live="polite" className="w-full text-center text-xs text-muted-foreground lg:w-auto">
        {notice}
      </p>
    </div>
  );
}
