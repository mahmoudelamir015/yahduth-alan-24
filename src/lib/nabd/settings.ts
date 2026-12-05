import { unstable_cache } from "next/cache";
import { supabase } from "@/lib/supabase";
import { cityBySlug, nabdDefaultCity } from "./cities";

/**
 * إعدادات الشريط — بتُقرأ من عمود site_settings.nabd (نفس جدول إعدادات الموقع).
 *
 * ليه هنا؟ الموقع كله أصلاً بيقرأ إعداداته من site_settings، فالشريط بيتبع
 * نفس الطريقة: تعديل خلية JSON واحدة في قاعدة البيانات يفعّل/يوقف الشريط
 * أو أي قسم فيه فوراً — من غير أي نشر جديد.
 *
 * Fail-open: لو العمود مش موجود (قبل تشغيل الـ migration) أو القراءة فشلت،
 * الشريط بيشتغل بالإعدادات الافتراضية بدل ما يختفي فجأة.
 */
export interface NabdSettings {
  enabled: boolean;
  prayers: boolean;
  cityPicker: boolean;
  /** بطاقة تثبيت التطبيق (أندرويد) — true = تظهر لما المتصفح يسمح، false = متظهرش خالص. */
  install: boolean;
  defaultCity: string;
}

export const nadbDefaults: NabdSettings = {
  enabled: true,
  prayers: true,
  cityPicker: true,
  install: true,
  defaultCity: nabdDefaultCity,
};

function coerce(raw: unknown): NabdSettings {
  if (!raw || typeof raw !== "object") return nadbDefaults;
  const value = raw as Record<string, unknown>;
  const bool = (key: keyof NabdSettings, fallback: boolean) =>
    typeof value[key] === "boolean" ? (value[key] as boolean) : fallback;
  const city = typeof value["defaultCity"] === "string" ? value["defaultCity"] : nadbDefaults.defaultCity;
  return {
    enabled: bool("enabled", nadbDefaults.enabled),
    prayers: bool("prayers", nadbDefaults.prayers),
    cityPicker: bool("cityPicker", nadbDefaults.cityPicker),
    install: bool("install", nadbDefaults.install),
    defaultCity: cityBySlug(city) ? city : nadbDefaults.defaultCity,
  };
}

async function readNabdSettings(): Promise<NabdSettings> {
  if (!supabase) return nadbDefaults;
  try {
    const { data, error } = await supabase.from("site_settings").select("nabd").eq("id", true).maybeSingle();
    if (error || !data) return nadbDefaults;
    return coerce((data as { nabd?: unknown }).nabd);
  } catch {
    return nadbDefaults;
  }
}

export const cachedNabdSettings = (): Promise<NabdSettings> =>
  unstable_cache(readNabdSettings, ["nabd-settings"], { tags: ["nabd-settings", "settings"], revalidate: 300 })();
