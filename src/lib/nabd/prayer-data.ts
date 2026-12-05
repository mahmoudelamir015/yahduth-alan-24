import { readFileSync } from "node:fs";
import { join } from "node:path";
import { dayOfYear, daysInYear } from "./time";

/**
 * قراءة ملفات المواقيت المحسوبة مسبقاً (public/data/nabd/prayer).
 *
 * الملفات دي متولّدة بسكربت scripts/nabd/build-data.mjs — مفيش أي حساب
 * فلكي وقت الزيارة، ومفيش أي طلب خارجي. القراءة من الديسك مع كاش في الذاكرة،
 * فتكلفتها على السيرفر صفر تقريبًا.
 */

const cache = new Map<string, number[]>();

function readYear(slug: string, year: number): number[] | null {
  const key = `${slug}-${year}`;
  const cached = cache.get(key);
  if (cached) return cached;
  try {
    const file = join(process.cwd(), "public", "data", "nabd", "prayer", `${key}.json`);
    const parsed = JSON.parse(readFileSync(file, "utf8")) as { t?: unknown };
    if (!Array.isArray(parsed.t)) return null;
    const times = parsed.t as number[];
    cache.set(key, times);
    return times;
  } catch {
    return null;
  }
}

/** [فجر، شروق، ظهر، عصر، مغرب، عشاء] بالدقائق لتاريخ YYYY-MM-DD. */
export function prayerTimesForDate(slug: string, iso: string): number[] | null {
  const [year, month, day] = iso.split("-").map(Number);
  if (!year || !month || !day) return null;
  const data = readYear(slug, year);
  if (!data) return null;
  const index = dayOfYear(year, month, day);
  if (index < 0 || index >= daysInYear(year)) return null;
  const slice = data.slice(index * 6, index * 6 + 6);
  return slice.length === 6 ? slice : null;
}
