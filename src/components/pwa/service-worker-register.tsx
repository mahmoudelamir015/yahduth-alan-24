"use client";

import { useEffect } from "react";

/**
 * تسجيل الـ Service Worker — في الإنتاج فقط (في التطوير بيعطّل hot reload).
 * بيسجّل بعد load عشان مايزاحمش أول رسمة للصفحة.
 */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;

    const register = () => {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
        /* الفشل هنا مش بيأثر على الموقع */
      });
    };

    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });

    return () => window.removeEventListener("load", register);
  }, []);

  return null;
}
