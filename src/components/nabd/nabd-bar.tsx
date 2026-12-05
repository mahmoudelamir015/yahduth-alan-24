import { NabdClient } from "./nabd-client";
import { cityBySlug, nabdCities, nabdCityOptions } from "@/lib/nabd/cities";
import { prayerTimesForDate } from "@/lib/nabd/prayer-data";
import { ramadanInfo } from "@/lib/nabd/ramadan";
import { addDays, cairoNow } from "@/lib/nabd/time";
import type { NabdSettings } from "@/lib/nabd/settings";

/**
 * شريط «نبض اليوم» — مكوّن سيرفر.
 *
 * كل البيانات اللي بيحتاجها الزائر لأول رسمة (مواقيت اليوم وحالة رمضان)
 * بتتجهّز هنا من ملفات ثابتة — يعني الشريط بيظهر كامل في HTML الأول من غير
 * أي طلب شبكة ومن غير أي JavaScript، ومفيش أي CLS.
 *
 * لو ملف المواقيت مش موجود أو الشريط متوقف من الإعدادات → بيرجع null
 * بهدوء، والموقع بيكمل عادي من غيره.
 */
export function NabdBar({ settings }: { settings: NabdSettings }) {
  if (!settings.enabled) return null;

  const city = cityBySlug(settings.defaultCity) ?? nabdCities[0];
  if (!city) return null;

  const now = cairoNow();
  const today = prayerTimesForDate(city.slug, now.iso);
  if (!today) return null;
  const tomorrow = prayerTimesForDate(city.slug, addDays(now.iso, 1));

  return (
    <NabdClient
      city={{ s: city.slug, n: city.name, g: city.governorate }}
      cities={nabdCityOptions}
      today={now.iso}
      nowMinutes={now.minutes}
      times={{ today, tomorrow }}
      ramadan={ramadanInfo(now.iso)}
      settings={{ prayers: settings.prayers, cityPicker: settings.cityPicker }}
    />
  );
}
