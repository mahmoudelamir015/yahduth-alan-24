import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * قراءة إعدادات Supabase بأسلوب bracket حتى لا يستبدلها Next.js وقت البناء.
 *
 * التنضيف مهم جداً: قيم Vercel المنسوخة كثيراً ما تحتوي على مسافة أو سطر جديد
 * أو علامات تنصيص (") أو سلاش في الآخر أو حتى مسار كامل (/rest/v1).
 * أي واحدة من دول تكسر DNS/الطلب فترجع TypeError: fetch failed.
 */
function clean(value: string | undefined): string {
  return (value ?? "").replace(/^[\s"'`]+|[\s"'`]+$/g, "").trim();
}

/** يرجع origin فقط (scheme + host) ويتجاهل أي مسار أو سلاش زائد. */
function normalizeUrl(raw: string): string {
  if (!raw) return "";
  try {
    return new URL(raw.includes("://") ? raw : `https://${raw}`).origin;
  } catch {
    return "";
  }
}

/** استخراج project ref من مفتاح JWT (مفاتيح anon/legacy) — للمقارنة فقط. */
function refFromJwt(key: string): string | null {
  if (!key.startsWith("eyJ")) return null;
  const payload = key.split(".")[1];
  if (!payload) return null;
  try {
    // atob متاح في Node و Edge و المتصفح — نفس الملف يستخدمه السيرفر والعميل.
    const json = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/"))) as { ref?: string };
    return typeof json.ref === "string" ? json.ref : null;
  } catch {
    return null;
  }
}

/** أسماء مشاريع معروفة — للمطابقة التقريبية لو الرابط فيه حرف زيادة/ناقص. */
const KNOWN_PROJECT_REFS = ["nlkfsychshqumedoeapa"];

/** Levenshtein بسيط (المسافة الأقل = أقرب اسم). */
function editDistance(a: string, b: string): number {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const distance: number[][] = Array.from({ length: rows }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j < cols; j += 1) distance[0]![j] = j;
  for (let i = 1; i < rows; i += 1) {
    for (let j = 1; j < cols; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      distance[i]![j] = Math.min(distance[i - 1]![j]! + 1, distance[i]![j - 1]! + 1, distance[i - 1]![j - 1]! + cost);
    }
  }
  return distance[rows - 1]![cols - 1]!;
}

/** أقرب مشروع معروف للـ ref المكتوب (لو الفرق حرفين أو أقل). */
function nearestProjectRef(ref: string | null): string | null {
  if (!ref) return null;
  if (KNOWN_PROJECT_REFS.includes(ref)) return null;
  let best: { name: string; distance: number } | null = null;
  for (const name of KNOWN_PROJECT_REFS) {
    const distance = editDistance(ref, name);
    if (!best || distance < best.distance) best = { name, distance };
  }
  return best && best.distance <= 2 ? best.name : null;
}

const rawUrl = clean(process.env["NEXT_PUBLIC_SUPABASE_URL"]);
const key = clean(process.env["NEXT_PUBLIC_SUPABASE_ANON_KEY"]);

/**
 * في المتصفح لا يمتلك Next.js نسخة حقيقية من process.env — القيم تُحقن وقت
 * البناء فقط عند الوصول المباشر process.env.NEXT_PUBLIC_X (وليس بالأقواس
 * المربعة). فنجرب الأول القيمة وقت التشغيل، ولو فاضية (عميل) نستخدم المحقونة.
 */
const buildTimeUrl = clean(process.env.NEXT_PUBLIC_SUPABASE_URL);
const buildTimeKey = clean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
const browserFallback = typeof window !== "undefined";
const runtimeUrl = rawUrl || (browserFallback ? buildTimeUrl : "");
const runtimeKey = key || (browserFallback ? buildTimeKey : "");
const normalizedUrl = normalizeUrl(runtimeUrl);
const keyRef = refFromJwt(runtimeKey);
const urlRef = normalizedUrl ? new URL(normalizedUrl).hostname.split(".")[0] ?? null : null;

/**
 * ترتيب اختيار الهوست:
 *   1) ref مفتاح JWT (لو المفتاح legacy) — المفتاح هو المرجع.
 *   2) أقرب مشروع معروف للـ ref المكتوب في الـ URL (لو فيه حرف زيادة/ناقص).
 *   3) الـ URL نفسه زي ما هو.
 */
const corrUrlRef = keyRef ?? nearestProjectRef(urlRef);
const resolvedUrl = corrUrlRef ? `https://${corrUrlRef}.supabase.co` : normalizedUrl;

export const supabaseUrl = resolvedUrl;
export const supabaseKey = runtimeKey;
export const hasSupabaseEnv = Boolean(resolvedUrl && runtimeKey);

export const supabaseConfig = {
  rawUrlLooksInvalid: Boolean(rawUrl && !normalizedUrl),
  normalizedUrl,
  resolvedUrl,
  urlRef,
  keyRef,
  correctedRef: corrUrlRef,
  refMismatch: Boolean(corrUrlRef && urlRef && corrUrlRef !== urlRef),
  keyKind: runtimeKey.startsWith("sb_publishable_") ? "publishable" : runtimeKey.startsWith("eyJ") ? "jwt" : runtimeKey ? "unknown" : "missing",
  keyLength: runtimeKey.length,
} as const;

/**
 * fetch مع إعادة محاولة واحدة عند فشل الشبكة، وطباعة سبب الفشل الكامل
 * في لوجز Vercel (cause.code = ENOTFOUND / ETIMEDOUT / ECONNRESET ...).
 */
/**
 * AbortSignal.timeout مش موجودة في سفاري أقدم من 16.4 ولا في متصفحات أندرويد
 * القديمة — استدعاؤها هناك بيرمي TypeError. بنستخدمها لو موجودة، وإلا مؤقت عادي.
 */
function timeoutSignal(ms: number): AbortSignal | undefined {
  if (typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function") {
    return AbortSignal.timeout(ms);
  }
  if (typeof AbortController === "undefined") return undefined;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms) as unknown as { unref?: () => void };
  timer.unref?.();
  return controller.signal;
}

async function resilientFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const request = (): Promise<Response> => fetch(input, { ...init, signal: init?.signal ?? timeoutSignal(15_000) });
  try {
    return await request();
  } catch (error) {
    const cause = (error as Error & { cause?: { code?: string; message?: string } }).cause;
    console.error("[supabase] fetch failed:", {
      target: input instanceof Request ? input.url : String(input),
      message: error instanceof Error ? error.message : String(error),
      code: cause?.code ?? null,
      cause: cause?.message ?? null,
    });
    await new Promise((resolve) => setTimeout(resolve, 400));
    return request();
  }
}

/** عنوان خطأ شبكة واضح (ENOTFOUND / timeout ...) — للـ endpoint التشخيصي. */
export function failureCode(error: unknown): string | null {
  if (!(error instanceof Error)) return null;
  const cause = (error as Error & { cause?: { code?: string } }).cause;
  return cause?.code ?? (error.name === "TimeoutError" || error.name === "AbortError" ? "TIMEOUT" : null);
}

/**
 * إنشاء عميل باستخدام عنوان بديل — يُستخدم في التشخيص للتجربة على مشروع آخر
 * (بعد التأكد إن الاسم قابل للـ DNS) مع نفس المفتاح.
 */
export function createSupabaseClient(url: string): SupabaseClient | null {
  if (!url || !runtimeKey) return null;
  return createClient(url, runtimeKey, { auth: { persistSession: false }, global: { fetch: resilientFetch } });
}

export const supabase = hasSupabaseEnv ? createSupabaseClient(resolvedUrl) : null;

/** اسم هوست Supabase الفعلي (بدون كشف أي سر) — للتشخيص. */
export function supabaseHost(): string | null {
  if (!normalizedUrl) return null;
  try {
    return new URL(normalizedUrl).host;
  } catch {
    return normalizedUrl;
  }
}

/** هل القيمة المكتوبة في Vercel بالشكل الصحيح (URL كامل لمشروع Supabase)؟ */
export function validateSupabaseUrl(): { valid: boolean; problems: string[] } {
  const problems: string[] = [];
  if (!rawUrl) problems.push("NEXT_PUBLIC_SUPABASE_URL فاضي.");
  else {
    if (rawUrl !== rawUrl.trim()) problems.push("القيمة فيها مسافة/سطر جديد في البداية أو النهاية.");
    if (/^["'`]|["'`]$/.test(rawUrl)) problems.push("القيمة فيها علامات تنصيص.");
    if (!/^https:\/\/[a-z0-9]{20}\.supabase\.co$/i.test(rawUrl)) problems.push("القيمة ليست بالشكل: https://<project-ref>.supabase.co فقط (بدون /rest/v1 أو سلاش في الآخر).");
    if (urlRef && urlRef.length !== 20) problems.push(`اسم المشروع في الـ URL طوله ${urlRef.length} حرف (المطلوب 20).`);
  }
  if (!key) problems.push("NEXT_PUBLIC_SUPABASE_ANON_KEY فاضي.");
  else if (!runtimeKey) problems.push("NEXT_PUBLIC_SUPABASE_ANON_KEY غير متاح في هذا السياق.");
  return { valid: problems.length === 0, problems };
}
