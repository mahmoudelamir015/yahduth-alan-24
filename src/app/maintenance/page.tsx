import type { Metadata } from "next";
import Link from "next/link";
import { siteConfig } from "@/config/site";
import { maintenanceState } from "@/lib/news";

export const revalidate = 10;

export const metadata: Metadata = {
  title: `الموقع تحت الصيانة | ${siteConfig.name}`,
  description: "الموقع تحت الصيانة حاليًا، هنرجع قريبًا بإذن الله.",
  robots: { index: false, follow: false },
};

const dateFormatter = new Intl.DateTimeFormat("ar-EG", {
  dateStyle: "full",
  timeStyle: "short",
  timeZone: "Africa/Cairo",
});

function remainingLabel(iso: string | null): string | null {
  if (!iso) return null;
  const target = new Date(iso).getTime();
  if (Number.isNaN(target)) return null;
  const diff = target - Date.now();
  if (diff <= 0) return "خلال وقت قريب جدًا";
  const hours = Math.floor(diff / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  if (hours >= 24) {
    const days = Math.floor(hours / 24);
    return `خلال ${days} ${days === 1 ? "يوم" : "أيام"}`;
  }
  if (hours > 0) return `خلال ${hours} ساعة و${minutes} دقيقة`;
  return `خلال ${minutes} دقيقة`;
}

export default async function MaintenancePage() {
  const state = await maintenanceState();
  const expected = state.expectedAt ? new Date(state.expectedAt) : null;
  const validExpected = expected && !Number.isNaN(expected.getTime());
  const remaining = remainingLabel(state.expectedAt);

  return (
    <main
      id="main"
      dir="rtl"
      className="maintenance-shell relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-5 py-14 text-center"
    >
      {/* خلفية متحركة */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <span className="maintenance-orb maintenance-orb-1" />
        <span className="maintenance-orb maintenance-orb-2" />
        <span className="maintenance-orb maintenance-orb-3" />
        <span className="maintenance-grid" />
      </div>

      <div className="relative z-10 w-full max-w-xl">
        <div className="maintenance-badge mx-auto flex h-24 w-24 items-center justify-center rounded-3xl">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-12 w-12" aria-hidden>
            <path strokeLinecap="round" strokeLinejoin="round" d="m14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
          </svg>
        </div>

        <p className="maintenance-fade mt-8 text-sm font-bold tracking-widest text-primary">{siteConfig.name}</p>

        <h1 className="maintenance-fade maintenance-delay-1 mt-3 font-heading text-4xl font-extrabold leading-tight md:text-5xl">
          الموقع تحت الصيانة
        </h1>

        <p className="maintenance-fade maintenance-delay-2 mt-4 text-lg leading-8 text-muted-foreground">
          بنطوّر حاجات جديدة وهنرجع قريبًا بإذن الله. شكرًا لصبركم.
        </p>

        {state.reason && (
          <div className="maintenance-fade maintenance-delay-3 mt-8 rounded-2xl border border-border/70 bg-card/70 p-5 text-start backdrop-blur">
            <p className="text-xs font-bold tracking-wide text-muted-foreground">سبب الصيانة</p>
            <p className="mt-2 whitespace-pre-line leading-8">{state.reason}</p>
          </div>
        )}

        {validExpected && (
          <div className="maintenance-fade maintenance-delay-4 mt-4 grid gap-3 rounded-2xl border border-border/70 bg-card/70 p-5 text-start backdrop-blur sm:grid-cols-2">
            <div>
              <p className="text-xs font-bold tracking-wide text-muted-foreground">وقت العودة المتوقع</p>
              <p className="mt-1 font-bold">{dateFormatter.format(expected)}</p>
            </div>
            {remaining && (
              <div>
                <p className="text-xs font-bold tracking-wide text-muted-foreground">باقي تقريبًا</p>
                <p className="mt-1 font-bold text-primary">{remaining}</p>
              </div>
            )}
          </div>
        )}

        <div className="maintenance-fade maintenance-delay-4 mt-8 flex justify-center gap-1.5" aria-hidden>
          {[0, 1, 2].map((dot) => (
            <span key={dot} className={`maintenance-dot maintenance-dot-${dot + 1}`} />
          ))}
        </div>

        <p className="maintenance-fade maintenance-delay-4 mt-8 text-sm text-muted-foreground">
          فريق العمل —{" "}
          <Link href="/" className="font-bold text-primary hover:underline">
            جرّب إعادة التحميل لاحقًا
          </Link>
        </p>
      </div>
    </main>
  );
}
