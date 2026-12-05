"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  CalendarDays,
  ChevronDown,
  MapPin,
  Moon,
  Pause,
  Play,
  Search,
  Sun,
  Sunrise,
  Sunset,
  X,
} from "lucide-react";
import type { NabdSettings } from "@/lib/nabd/settings";
import type { NabdCityOption } from "@/lib/nabd/cities";
import {
  cairoNow,
  dayOfYear,
  formatClock,
  formatRemaining,
  normalizeArabic,
  toArabicDigits,
} from "@/lib/nabd/time";

const PRAYERS = [
  { key: "fajr", label: "الفجر" },
  { key: "shorouk", label: "الشروق" },
  { key: "dhuhr", label: "الظهر" },
  { key: "asr", label: "العصر" },
  { key: "maghrib", label: "المغرب" },
  { key: "isha", label: "العشاء" },
] as const;

const IMSAK_OFFSET = 10;

export interface NabdClientProps {
  city: NabdCityOption;
  cities: NabdCityOption[];
  today: string;
  nowMinutes: number;
  times: { today: number[]; tomorrow: number[] | null };
  ramadan: { active: boolean; day: number; start: string; end: string; eid: string } | null;
  settings: Pick<NabdSettings, "prayers" | "cityPicker">;
}

interface CityTimes {
  today: number[];
  tomorrow: number[] | null;
}

function sliceFor(data: { t?: number[] } | null, year: number, iso: string): number[] | null {
  if (!data || !Array.isArray(data.t)) return null;
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d || y !== year) return null;
  const index = dayOfYear(y, m, d);
  const slice = data.t.slice(index * 6, index * 6 + 6);
  return slice.length === 6 ? slice : null;
}

async function fetchTimes(slug: string, iso: string): Promise<CityTimes | null> {
  const year = Number(iso.slice(0, 4));
  const [current, next] = await Promise.all([
    fetch(`/data/nabd/prayer/${slug}-${year}.json`).then((response) => (response.ok ? response.json() : null)),
    iso.endsWith("-12-31")
      ? fetch(`/data/nabd/prayer/${slug}-${year + 1}.json`).then((response) => (response.ok ? response.json() : null))
      : Promise.resolve(null),
  ]);
  const today = sliceFor(current, year, iso);
  if (!today) return null;
  const tomorrowIso = iso.endsWith("-12-31") ? `${year + 1}-01-01` : null;
  const tomorrow = tomorrowIso ? sliceFor(next, year + 1, tomorrowIso) : sliceFor(current, year, addOneDay(iso));
  return { today, tomorrow };
}

function addOneDay(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, (d ?? 1) + 1));
  return date.toISOString().slice(0, 10);
}

interface NextPrayer {
  index: number;
  label: string;
  at: number;
  prev: number;
  tomorrow: boolean;
}

function resolveNext(times: CityTimes, nowMinutes: number): NextPrayer | null {
  for (let index = 0; index < times.today.length; index += 1) {
    const at = times.today[index];
    if (typeof at !== "number" || at <= nowMinutes) continue;
    const prev = index === 0 ? (times.today[5] ?? at) - 1440 : (times.today[index - 1] ?? at);
    return { index, label: PRAYERS[index]?.label ?? "", at, prev, tomorrow: false };
  }
  const fajrTomorrow = times.tomorrow?.[0];
  if (typeof fajrTomorrow !== "number") return null;
  return { index: 0, label: PRAYERS[0].label, at: fajrTomorrow + 1440, prev: times.today[5] ?? fajrTomorrow, tomorrow: true };
}

export function NabdClient({ city, cities, today, nowMinutes, times, ramadan, settings }: NabdClientProps) {
  const [expanded, setExpanded] = useState(false);
  const [activeCity, setActiveCity] = useState(city);
  const [activeTimes, setActiveTimes] = useState<CityTimes>(times);
  const [loading, setLoading] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [motionPaused, setMotionPaused] = useState(false);
  const [clock, setClock] = useState({ iso: today, minutes: nowMinutes });
  const searchRef = useRef<HTMLInputElement>(null);
  const panelId = useId();

  // المدينة المحفوظة في المتصفح — الاختيار يدوي فقط، ومفيش أي طلب لموقع الزائر.
  useEffect(() => {
    let slug: string | null = null;
    try {
      slug = window.localStorage.getItem("nabd-city");
    } catch {
      slug = null;
    }
    if (!slug || slug === city.s) return;
    const saved = cities.find((item) => item.s === slug);
    if (!saved) return;
    let cancelled = false;
    fetchTimes(saved.s, today).then((result) => {
      if (cancelled || !result) return;
      setActiveCity(saved);
      setActiveTimes(result);
    });
    return () => {
      cancelled = true;
    };
  }, [cities, city.s, today]);

  useEffect(() => {
    try {
      setMotionPaused(window.localStorage.getItem("nabd-motion") === "paused");
    } catch {
      setMotionPaused(false);
    }
  }, []);

  // العداد يتحدّث مرة كل دقيقة — مش كل ثانية.
  useEffect(() => {
    const tick = () => {
      const now = cairoNow();
      setClock((previous) => (previous.iso === now.iso && previous.minutes === now.minutes ? previous : { iso: now.iso, minutes: now.minutes }));
    };
    const timer = window.setInterval(tick, 60_000);
    const onVisible = () => {
      if (document.visibilityState === "visible") tick();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  // لو الزائر ساب الصفحة مفتوحة وعدّى منتصف الليل: نجيب مواقيت اليوم الجديد.
  useEffect(() => {
    if (clock.iso === today) return;
    let cancelled = false;
    setLoading(true);
    fetchTimes(activeCity.s, clock.iso).then((result) => {
      if (cancelled) return;
      if (result) setActiveTimes(result);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [clock.iso, today, activeCity.s]);

  useEffect(() => {
    if (!pickerOpen) return;
    const timer = window.setTimeout(() => searchRef.current?.focus(), 40);
    return () => window.clearTimeout(timer);
  }, [pickerOpen]);

  const next = useMemo(() => resolveNext(activeTimes, clock.minutes), [activeTimes, clock.minutes]);

  const imsakToday = typeof activeTimes.today[0] === "number" ? activeTimes.today[0] - IMSAK_OFFSET : null;
  const iftarToday = activeTimes.today[4] ?? null;
  const imsakTomorrow = typeof activeTimes.tomorrow?.[0] === "number" ? activeTimes.tomorrow[0] + 1440 - IMSAK_OFFSET : null;

  const ramadanLine = useMemo(() => {
    if (!ramadan?.active || imsakToday == null || iftarToday == null) return null;
    if (clock.minutes < imsakToday) {
      return { label: "باقي للإمساك", remaining: imsakToday - clock.minutes, imsak: imsakToday, iftar: iftarToday };
    }
    if (clock.minutes < iftarToday) {
      return { label: "باقي للإفطار", remaining: iftarToday - clock.minutes, imsak: imsakToday, iftar: iftarToday };
    }
    if (imsakTomorrow != null) {
      return { label: "باقي للإمساك", remaining: imsakTomorrow - clock.minutes, imsak: imsakTomorrow - 1440, iftar: iftarToday };
    }
    return { label: "باقي للإفطار", remaining: 0, imsak: imsakToday, iftar: iftarToday };
  }, [ramadan?.active, imsakToday, iftarToday, imsakTomorrow, clock.minutes]);

  const progress = next ? Math.min(1, Math.max(0, (clock.minutes - next.prev) / Math.max(1, next.at - next.prev))) : 0;

  const chooseCity = useCallback(
    async (option: NabdCityOption) => {
      setPickerOpen(false);
      setQuery("");
      if (option.s === activeCity.s) return;
      setLoading(true);
      try {
        window.localStorage.setItem("nabd-city", option.s);
      } catch {
        /* التخزين ممنوع في بعض المتصفحات — الشريط يفضل شغال بالمدينة الحالية */
      }
      const result = await fetchTimes(option.s, clock.iso);
      setLoading(false);
      if (!result) return;
      setActiveCity(option);
      setActiveTimes(result);
    },
    [activeCity.s, clock.iso],
  );

  const toggleMotion = useCallback(() => {
    setMotionPaused((previous) => {
      const value = !previous;
      try {
        window.localStorage.setItem("nabd-motion", value ? "paused" : "on");
      } catch {
        /* تجاهل */
      }
      return value;
    });
  }, []);

  const filtered = useMemo(() => {
    const needle = normalizeArabic(query);
    if (!needle) return cities;
    return cities.filter((item) => normalizeArabic(`${item.n} ${item.g}`).includes(needle));
  }, [cities, query]);

  const prayerIcon = (index: number, size = 15) => {
    if (index === 0) return <Moon size={size} className="nabd-ico" />;
    if (index === 1) return <Sunrise size={size} className="nabd-ico" />;
    if (index === 4) return <Sunset size={size} className="nabd-ico" />;
    if (index === 5) return <Moon size={size} className="nabd-ico" />;
    return <Sun size={size} className="nabd-ico" />;
  };

  return (
    <div className="nabd" data-expanded={expanded ? "true" : "false"} data-motion={motionPaused ? "paused" : "on"}>
      <div className="container-site">
        <button
          type="button"
          className="nabd-main"
          aria-expanded={expanded}
          aria-controls={panelId}
          onClick={() => setExpanded((value) => !value)}
        >
          <span className="nabd-badge">
            <span className="nabd-dot" aria-hidden />
            {ramadan?.active ? "نبض اليوم · رمضان" : "نبض اليوم"}
          </span>

          {ramadan?.active && ramadanLine && settings.prayers ? (
            <>
              <span className="nabd-pray nabd-imsak">
                <Moon size={15} className="nabd-ico" />
                <span className="nabd-k nabd-k-ramadan">الإمساك</span>
                <strong className="nabd-v">{formatClock(ramadanLine.imsak)}</strong>
              </span>
              <span className="nabd-pray">
                <Sunset size={15} className="nabd-ico" />
                <span className="nabd-k nabd-k-ramadan">الإفطار</span>
                <strong className="nabd-v">{formatClock(ramadanLine.iftar)}</strong>
              </span>
              <span className="nabd-count" aria-live="off">
                {ramadanLine.label}
                <strong key={ramadanLine.remaining}>{formatRemaining(ramadanLine.remaining)}</strong>
              </span>
            </>
          ) : (
            next &&
            settings.prayers && (
              <>
                <span className="nabd-pray">
                  {prayerIcon(next.index)}
                  <span className="nabd-k">{next.label}</span>
                  <strong className="nabd-v">{formatClock(next.at)}</strong>
                </span>
                <span className="nabd-count" aria-live="off">
                  باقي
                  <strong key={Math.round(next.at - clock.minutes)}>{formatRemaining(next.at - clock.minutes)}</strong>
                </span>
              </>
            )
          )}

          <span className="nabd-end">
            {ramadan?.active && (
              <span className="nabd-ram-day">
                <CalendarDays size={14} className="nabd-ico" />
                <span className="nabd-occ-name">اليوم {toArabicDigits(ramadan.day)} من رمضان</span>
              </span>
            )}
            <span className="nabd-chev" aria-hidden>
              <ChevronDown size={16} />
            </span>
          </span>
        </button>
      </div>

      {expanded && (
        <div className="nabd-panel container-site" id={panelId} role="region" aria-label="نبض اليوم — التفاصيل">
          <div className="nabd-head">
            {settings.cityPicker ? (
              <button type="button" className="nabd-city" onClick={() => setPickerOpen((value) => !value)} aria-expanded={pickerOpen}>
                <MapPin size={14} />
                <span className="nabd-city-name">
                  {activeCity.n} <span className="nabd-city-gov">· {activeCity.g}</span>
                </span>
                <span className="nabd-city-cta">{loading ? "…" : "تغيير المدينة"}</span>
              </button>
            ) : (
              <span className="nabd-city-name">
                {activeCity.n} <span className="nabd-city-gov">· {activeCity.g}</span>
              </span>
            )}
            <span className="nabd-src">
              المواقيت محسوبة لـ{activeCity.n} — الهيئة المصرية العامة للمساحة
            </span>
          </div>

          {pickerOpen && (
            <div className="nabd-pick" role="dialog" aria-label="اختيار المدينة">
              <div className="nabd-pick-head">
                <label className="nabd-search">
                  <Search size={15} />
                  <input
                    ref={searchRef}
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="ابحث عن محافظة أو مدينة"
                    aria-label="ابحث عن محافظة أو مدينة"
                  />
                </label>
                <button type="button" className="nabd-close" onClick={() => setPickerOpen(false)} aria-label="إغلاق">
                  <X size={16} />
                </button>
              </div>
              <ul className="nabd-list">
                {filtered.length === 0 && <li className="nabd-empty">مفيش نتيجة بالاسم ده.</li>}
                {filtered.map((option) => (
                  <li key={option.s}>
                    <button
                      type="button"
                      className="nabd-option"
                      data-active={option.s === activeCity.s ? "true" : "false"}
                      onClick={() => chooseCity(option)}
                    >
                      <span>{option.n}</span>
                      <span className="nabd-option-gov">{option.g}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {settings.prayers && (
            <>
              <ul className="nabd-tiles">
                {PRAYERS.map((prayer, index) => {
                  const value = activeTimes.today[index];
                  const isNext = next?.index === index && !next.tomorrow;
                  return (
                    <li key={prayer.key} className="nabd-tile" data-next={isNext ? "true" : "false"}>
                      <span className="nabd-tile-label">
                        {prayerIcon(index, 13)}
                        {prayer.label}
                      </span>
                      <strong className="nabd-tile-time">{typeof value === "number" ? formatClock(value) : "—"}</strong>
                      {isNext && <span className="nabd-tile-next">التالية</span>}
                    </li>
                  );
                })}
              </ul>

              {next && (
                <div className="nabd-prog">
                  <div className="nabd-track" aria-hidden>
                    <i style={{ transform: `scaleX(${progress.toFixed(4)})` }} />
                  </div>
                  <p className="nabd-prog-text">
                    <span>
                      باقي <strong key={Math.round(next.at - clock.minutes)}>{formatRemaining(next.at - clock.minutes)}</strong> على {next.label}
                      {next.tomorrow ? " (غداً)" : ""}
                    </span>
                    {ramadan?.active && <span className="nabd-prog-note">الإمساك قبل الفجر بـ{toArabicDigits(IMSAK_OFFSET)} دقائق</span>}
                  </p>
                </div>
              )}
            </>
          )}

          <div className="nabd-foot">
            <button type="button" className="nabd-link" onClick={toggleMotion} aria-pressed={motionPaused}>
              {motionPaused ? <Play size={13} /> : <Pause size={13} />}
              {motionPaused ? "تشغيل الحركة" : "إيقاف الحركة"}
            </button>
          </div>

        </div>
      )}
    </div>
  );
}
