import { unstable_cache } from "next/cache";
import { supabase } from "@/lib/supabase";

/**
 * الإعلانات في الموقع العام (migration 0033).
 *
 * القراءة من جدول ads بيتم تصفيتها بـ RLS: الزائر (anon) بيشوف الإعلانات
 * الشغّالة اللي في مدتها بس — فالجدولة والانتهاء التلقائي بيحصلوا في قاعدة
 * البيانات نفسها، مش في المتصفح.
 *
 * كل حاجة هنا fail-open: لو الـ migration لسه ما اتطبقتش أو الجدول مش موجود،
 * الدوال بترجع فاضي/مقفول والموقع بيفضل شغال عادي.
 */

export const ADS_TAG = "ads";

export type AdPlacement = "header" | "in_article" | "sidebar" | "footer";
export type AdType = "image" | "video" | "adsense";

export interface Ad {
  id: string;
  title: string | null;
  type: AdType;
  media_url: string | null;
  target_url: string | null;
  placement: AdPlacement;
}

export interface AdsenseSettings {
  enabled: boolean;
  publisherId: string | null;
}

export const AD_PLACEMENTS: readonly AdPlacement[] = ["header", "in_article", "sidebar", "footer"];

/** شكل معرّف الناشر في جوجل أدسنس: ca-pub- + 16 رقم. */
const PUBLISHER_PATTERN = /^ca-pub-\d{16}$/;

export function isValidPublisherId(value: string | null | undefined): boolean {
  return typeof value === "string" && PUBLISHER_PATTERN.test(value.trim());
}

const AD_FIELDS = "id,title,type,media_url,target_url,placement";

async function readAds(placement: AdPlacement): Promise<Ad[]> {
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from("ads")
      .select(AD_FIELDS)
      .eq("placement", placement)
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(3);
    if (error) {
      console.error("[ads] read failed:", error.message);
      return [];
    }
    return Array.isArray(data) ? (data as Ad[]) : [];
  } catch (error) {
    console.error("[ads] read threw:", error instanceof Error ? error.message : error);
    return [];
  }
}

/** إعلانات مكان معيّن — cached تحت tag "ads" عشان تظهر فوراً بعد أي تعديل من اللوحة. */
export const adsForPlacement = (placement: AdPlacement): Promise<Ad[]> =>
  unstable_cache(() => readAds(placement), ["ads", placement], { tags: [ADS_TAG], revalidate: 60 })();

async function readAdsense(): Promise<AdsenseSettings> {
  if (!supabase) return { enabled: false, publisherId: null };
  try {
    const { data, error } = await supabase
      .from("site_settings")
      .select("adsense_publisher_id, adsense_enabled")
      .eq("id", true)
      .maybeSingle<{ adsense_publisher_id: string | null; adsense_enabled: boolean | null }>();
    if (error || !data) return { enabled: false, publisherId: null };
    return {
      enabled: data.adsense_enabled === true,
      publisherId: data.adsense_publisher_id ?? null,
    };
  } catch {
    // العمود مش موجود قبل migration 0033 → أدسنس مقفول، والموقع عادي.
    return { enabled: false, publisherId: null };
  }
}

/** إعدادات أدسنس العامة (Publisher ID + التفعيل) — بيديرها المدير العام فقط من اللوحة. */
export const adsenseSettings = (): Promise<AdsenseSettings> =>
  unstable_cache(readAdsense, ["adsense-settings"], { tags: [ADS_TAG], revalidate: 60 })();
