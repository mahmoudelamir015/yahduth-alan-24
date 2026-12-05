const FALLBACK_SITE_URL = "https://yahduth24.dpdns.org";

/**
 * الرابط الأساسي للموقع بدون مسافات أو سلاش في الآخر.
 * بيقرأ NEXT_PUBLIC_SITE_URL، ولو فاضي أو غلط يرجع للدومين الحالي.
 */
export function siteUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim().replace(/\/+$/, "");
  if (!raw) return FALLBACK_SITE_URL;
  try {
    return new URL(raw).origin;
  } catch {
    return FALLBACK_SITE_URL;
  }
}
