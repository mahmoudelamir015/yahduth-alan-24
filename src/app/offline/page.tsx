import type { Metadata } from "next";
import Link from "next/link";
import { WifiOff } from "lucide-react";

/** صفحة بديلة بيخدمها الـ Service Worker لما النت يقطع. صفحة ثابتة بدون أي بيانات. */
export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "لا يوجد اتصال",
  robots: { index: false, follow: false },
};

export default function OfflinePage() {
  return (
    <main id="main" className="container-site flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <span className="grid h-16 w-16 place-items-center rounded-2xl bg-[#fdfbf7] text-[#7a2a3f] shadow-sm ring-1 ring-[#e1e7ef]">
        <WifiOff size={28} />
      </span>
      <h1 className="mt-5 font-heading text-2xl font-extrabold">لا يوجد اتصال بالإنترنت</h1>
      <p className="mt-3 max-w-md text-muted-foreground">
        الصفحة اللي بتفتحها مش محفوظة على جهازك، والاتصال قطع. أول ما النت يرجع الأخبار هتتحدث تلقائيًا.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-lg bg-primary px-5 py-2.5 font-heading text-sm font-bold text-primary-foreground transition-colors hover:opacity-90"
      >
        جرّب الصفحة الرئيسية
      </Link>
    </main>
  );
}
