"use client";

import Image from "next/image";
import { X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

type NavigatorWithStandalone = Navigator & { standalone?: boolean };

/**
 * دعوة تثبيت التطبيق — على موبايل أندرويد بس.
 *
 * قواعد ثابتة:
 *   • مش بتظهر على الآيفون ولا على الديسكتوب خالص (مفيش دليل ولا بديل).
 *   • مش بتظهر قبل ما المتصفح يقول إن التثبيت متاح فعلاً (beforeinstallprompt).
 *   • مش بتظهر لو التطبيق متثبت (standalone أو بعد appinstalled).
 *   • مفيش أي prompt تلقائي؛ الزائر هو اللي بيدوس.
 *   • الزائر يقدر يقفلها نهائياً، والقرار محفوظ في المتصفح.
 */
export function InstallButton({ enabled }: { enabled: boolean }) {
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [android, setAndroid] = useState(false);
  const [installed, setInstalled] = useState(true);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    if (!enabled) return;
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as NavigatorWithStandalone).standalone === true;
    setInstalled(standalone);

    try {
      setDismissed(window.localStorage.getItem("install-dismissed") === "1");
    } catch {
      setDismissed(false);
    }

    // أندرويد موبايل فقط: كروم أندرويد هو اللي بيبعت beforeinstallprompt.
    const userAgent = window.navigator.userAgent;
    setAndroid(/Android/i.test(userAgent) && !/iPad|iPhone|iPod/i.test(userAgent));

    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setPromptEvent(null);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, [enabled]);

  const dismiss = useCallback(() => {
    setDismissed(true);
    try {
      window.localStorage.setItem("install-dismissed", "1");
    } catch {
      /* تجاهل */
    }
  }, []);

  const install = useCallback(async () => {
    if (!promptEvent) return;
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    setPromptEvent(null);
    if (choice.outcome === "accepted") setInstalled(true);
  }, [promptEvent]);

  if (!enabled || !android || installed || dismissed || !promptEvent) return null;

  return (
    <div className="install-card" role="region" aria-label="تثبيت التطبيق">
      <button type="button" className="install-cta" onClick={install}>
        <Image className="install-logo" src="/icons/install-logo.png" alt="يحدث الآن 24" width={72} height={40} />
        <span className="install-label">
          <strong>تثبيت تطبيق يحدث الآن 24</strong>
          <small>افتح الأخبار بضغطة من شاشتك</small>
        </span>
      </button>
      <button type="button" className="install-close" onClick={dismiss} aria-label="إخفاء">
        <X size={15} />
      </button>
    </div>
  );
}
