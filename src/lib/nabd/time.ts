/**
 * أدوات الوقت الخاصة بشريط «نبض اليوم».
 *
 * كل الحساب هنا بسيط ومقصود: مفيش مكتبة تواريخ، ومفيش أي اعتماد على
 * Intl في المتصفح عشان النتيجة تكون واحدة على السيرفر وفي المتصفح
 * (اختلاف ICU بين المتصفحات كان ممكن يعمل hydration mismatch).
 */

export const NABD_TZ = "Africa/Cairo";

const AR_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"] as const;

/** يحوّل الأرقام لأرقام عربية-هندية زي باقي الموقع. */
export function toArabicDigits(value: number | string): string {
  return String(value).replace(/[0-9]/g, (digit) => AR_DIGITS[Number(digit)] ?? digit);
}

export interface CairoNow {
  /** YYYY-MM-DD بتوقيت القاهرة. */
  iso: string;
  year: number;
  month: number;
  day: number;
  /** الدقائق من منتصف الليل بتوقيت القاهرة. */
  minutes: number;
}

const cairoParts = new Intl.DateTimeFormat("en-GB", {
  timeZone: NABD_TZ,
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

/** الوقت الحالي بتوقيت القاهرة — يستخدمه السيرفر والمتصفح بنفس الشكل. */
export function cairoNow(date: Date = new Date()): CairoNow {
  const parts = cairoParts.formatToParts(date);
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? "0");
  const year = get("year");
  const month = get("month");
  const day = get("day");
  const hour = get("hour");
  const minute = get("minute");
  return {
    iso: `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
    year,
    month,
    day,
    minutes: hour * 60 + minute,
  };
}

/** رقم اليوم داخل السنة (0 = 1 يناير) — نفس ترتيب ملفات المواقيت. */
export function dayOfYear(year: number, month: number, day: number): number {
  return Math.round((Date.UTC(year, month - 1, day) - Date.UTC(year, 0, 1)) / 86400000);
}

export function daysInYear(year: number): number {
  return dayOfYear(year, 12, 31) + 1;
}

/** الفرق بالأيام بين تاريخين YYYY-MM-DD (موجب = المستقبل). */
export function daysBetween(fromIso: string, toIso: string): number {
  const parse = (iso: string) => {
    const [y, m, d] = iso.split("-").map(Number);
    return Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1);
  };
  return Math.round((parse(toIso) - parse(fromIso)) / 86400000);
}

export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** «٥:٠٠ م» */
export function formatClock(minutes: number): string {
  const normalized = ((minutes % 1440) + 1440) % 1440;
  const hour24 = Math.floor(normalized / 60);
  const minute = normalized % 60;
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const suffix = hour24 < 12 ? "ص" : "م";
  return `${toArabicDigits(hour12)}:${toArabicDigits(String(minute).padStart(2, "0"))} ${suffix}`;
}

/** «١:١١» أو «٢٠ د» — أقصر شكل مقروء للوقت الباقي. */
export function formatRemaining(minutes: number): string {
  const total = Math.max(0, Math.round(minutes));
  if (total < 60) return `${toArabicDigits(total)} د`;
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  if (rest === 0) return `${toArabicDigits(hours)} س`;
  return `${toArabicDigits(hours)}:${toArabicDigits(String(rest).padStart(2, "0"))}`;
}

/** «اليوم» / «غداً» / «بعد ٣ أيام» */
export function formatDaysAway(days: number): string {
  if (days <= 0) return "اليوم";
  if (days === 1) return "غداً";
  if (days === 2) return "بعد يومين";
  if (days <= 10) return `بعد ${toArabicDigits(days)} أيام`;
  return `بعد ${toArabicDigits(days)} يوماً`;
}

/** «الجمعة ٢٥ ديسمبر ٢٠٢٦» — بدون مكتبة، أسماء ثابتة. */
const AR_MONTHS = [
  "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
  "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر",
] as const;
const AR_WEEKDAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"] as const;

export function formatArabicDate(iso: string, withWeekday = true): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1));
  const weekday = AR_WEEKDAYS[date.getUTCDay()] ?? "";
  const body = `${toArabicDigits(d ?? 1)} ${AR_MONTHS[(m ?? 1) - 1] ?? ""} ${toArabicDigits(y ?? 1970)}`;
  return withWeekday ? `${weekday} ${body}` : body;
}

/** تطبيع عربي للبحث: همزات، تاء مربوطة، ياء، تشكيل. */
export function normalizeArabic(value: string): string {
  return value
    .replace(/[\u064B-\u0652\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .trim();
}
