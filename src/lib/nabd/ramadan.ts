import hijriDoc from "@/data/nabd/hijri.json";
import { daysBetween } from "./time";

/**
 * حالة رمضان — من ملف hijri.json المولّد مسبقاً (مفيش أي حساب هجري في المتصفح).
 */
export interface RamadanInfo {
  active: boolean;
  /** رقم اليوم من رمضان (1..30) — 0 لو مش رمضان. */
  day: number;
  start: string;
  end: string;
  eid: string;
}

const ramadanRanges = (hijriDoc as unknown as { ramadan: { start: string; end: string; eid: string; year: number }[] }).ramadan;

export function ramadanInfo(todayIso: string): RamadanInfo | null {
  const range = ramadanRanges.find((entry) => todayIso >= entry.start && todayIso <= entry.end);
  if (range) {
    return {
      active: true,
      day: daysBetween(range.start, todayIso) + 1,
      start: range.start,
      end: range.end,
      eid: range.eid,
    };
  }
  const next = ramadanRanges.find((entry) => entry.start > todayIso);
  return next ? { active: false, day: 0, start: next.start, end: next.end, eid: next.eid } : null;
}
