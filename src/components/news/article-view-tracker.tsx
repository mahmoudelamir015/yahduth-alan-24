"use client";

import { useEffect } from "react";
import { supabase } from "@/lib/supabase";

export function ArticleViewTracker({ articleId }: { articleId: string }) {
  useEffect(() => {
    if (!supabase) return;
    const key = `article-view:${articleId}`;
    try {
      if (window.sessionStorage.getItem(key)) return;
      window.sessionStorage.setItem(key, "1");
    } catch {
      return;
    }

    const referrerHost = (() => {
      try {
        const host = document.referrer ? new URL(document.referrer).hostname : "";
        return host && host !== window.location.hostname ? host : null;
      } catch {
        return null;
      }
    })();

    void (async () => {
      try {
        const current = await supabase.rpc("record_article_view", {
          p_article_id: articleId,
          p_referrer_host: referrerHost,
        });
        if (!current.error) return;

        const legacy = await supabase.rpc("record_article_view", { p_article_id: articleId });
        if (legacy.error) {
          try { window.sessionStorage.removeItem(key); } catch { /* ignore */ }
        }
      } catch {
        // تتبّع المشاهدة مش ضروري لتجربة القراءة — ممنوع يرمي خطأ غير معالج.
        try { window.sessionStorage.removeItem(key); } catch { /* ignore */ }
      }
    })();
  }, [articleId]);

  return null;
}