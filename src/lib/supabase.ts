import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * إعدادات Supabase.
 *
 * • على السيرفر: تُقرأ بالأقواس المربعة process.env["X"] حتى لا يثبّتها Next.js
 *   وقت البناء بقيمة قديمة/فاضية (سبب ظهور الموقع فاضي على Production).
 * • في المتصفح: process.env غير موجود فعلياً — القيم تُحقن وقت البناء فقط عند
 *   الوصول المباشر process.env.NEXT_PUBLIC_X، فنستخدمه كبديل هناك (نموذج اتصل بنا).
 *
 * التنضيف إجباري: قيم Vercel كثيراً ما تُنسخ بمسافة أو سطر جديد أو علامات تنصيص
 * أو سلاش زائد أو مسار كامل (/rest/v1) — أي واحدة منها تجعل الهوست غير صالح
 * فيفشل الـ fetch برسالة TypeError: fetch failed (cause.code = ENOTFOUND).
 */
function clean(value: string | undefined): string {
  return (value ?? "").replace(/^[\s"'\x60]+|[\s"'\x60]+$/g, "").trim();
}

/** origin فقط (scheme + host) — يتجاهل أي مسار أو سلاش زائد. */
function normalizeUrl(raw: string): string {
  if (!raw) return "";
  try {
    return new URL(raw.includes("://") ? raw : "https://" + raw).origin;
  } catch {
    return "";
  }
}

/** project ref من مفتاح JWT (مفاتيح anon القديمة) — للمقارنة فقط. */
function refFromJwt(value: string): string | null {
  if (!value.startsWith("eyJ")) return null;
  const payload = value.split(".")[1];
  if (!payload) return null;
  try {
    const json = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/"))) as { ref?: string };
    return typeof json.ref === "string" ? json.ref : null;
  } catch {
    return null;
  }
}

/** مشاريع معروفة (اسم المشروع ليس سراً — ظاهر في الرابط العام). */
const KNOWN_PROJECT_REFS = ["nlkfsychshqumedoeapa"];

function editDistance(a: string, b: string): number {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const table: number[][] = Array.from({ length: rows }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j < cols; j += 1) table[0]![j] = j;
  for (let i = 1; i < rows; i += 1) {
    for (let j = 1; j < cols; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      table[i]![j] = Math.min(table[i - 1]![j]! + 1, table[i]![j - 1]! + 1, table[i - 1]![j - 1]! + cost);
    }
  }
  return table[rows - 1]![cols - 1]!;
}

/** أقرب مشروع معروف (فرق حرفين أو أقل) — لإصلاح خطأ كتابة في اسم المشروع. */
function nearestProjectRef(ref: string | null): string | null {
  if (!ref || KNOWN_PROJECT_REFS.includes(ref)) return null;
  let best: { name: string; distance: number } | null = null;
  for (const name of KNOWN_PROJECT_REFS) {
    const distance = editDistance(ref, name);
    if (!best || distance < best.distance) best = { name, distance };
  }
  return best && best.distance <= 2 ? best.name : null;
}

const isBrowser = typeof window !== "undefined";

const runtimeRawUrl = clean(process.env["NEXT_PUBLIC_SUPABASE_URL"]);
const runtimeRawKey = clean(process.env["NEXT_PUBLIC_SUPABASE_ANON_KEY"]);
// القيم المحقونة وقت البناء — ضرورية في المتصفح فقط.
const buildUrl = clean(process.env.NEXT_PUBLIC_SUPABASE_URL);
const buildKey = clean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

const rawUrl = runtimeRawUrl || buildUrl;
const key = runtimeRawKey || buildKey;

const normalizedUrl = normalizeUrl(rawUrl);
const urlRef = normalizedUrl ? new URL(normalizedUrl).hostname.split(".")[0] ?? null : null;
const keyRef = refFromJwt(key);

/**
 * اختيار الهوست:
 *   1) ref المفتاح لو المفتاح JWT (المفتاح هو المرجع).
 *   2) إصلاح خطأ كتابة في اسم المشروع داخل الـ URL (فرق حرفين أو أقل).
 *   3) الـ URL نفسه كما هو.
 */
const correctedRef = keyRef ?? nearestProjectRef(urlRef);
const resolvedUrl = correctedRef ? "https://" + correctedRef + ".supabase.co" : normalizedUrl;

function detectKeyKind(): "publishable" | "jwt" | "unknown" | "missing" {
  if (!key) return "missing";
  if (key.startsWith("sb_publishable_")) return "publishable";
  if (key.startsWith("eyJ")) return "jwt";
  return "unknown";
}

export const supabaseUrl = resolvedUrl;
export const supabaseKey = key;
export const hasSupabaseEnv = Boolean(resolvedUrl && key);

export const supabaseConfig = {
  isServer: !isBrowser,
  rawUrlPresent: Boolean(rawUrl),
  rawUrlLooksInvalid: Boolean(rawUrl && !normalizedUrl),
  normalizedUrl,
  resolvedUrl,
  urlRef,
  keyRef,
  correctedRef,
  refMismatch: Boolean(correctedRef && urlRef && correctedRef !== urlRef),
  keyKind: detectKeyKind(),
  keyLength: key.length,
} as const;

/**
 * fetch مع إعادة محاولة واحدة عند فشل الشبكة + طباعة سبب الفشل الكامل في
 * لوجز Vercel (ENOTFOUND / ETIMEDOUT / ECONNRESET / UND_ERR_*).
 */
async function resilientFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const request = (): Promise<Response> => fetch(input, { ...init, signal: AbortSignal.timeout(15_000) });
  try {
    return await request();
  } catch (error) {
    const cause = (error as Error & { cause?: { code?: string; message?: string } }).cause;
    console.error("[supabase] fetch failed", {
      target: input instanceof Request ? input.url : String(input),
      message: error instanceof Error ? error.message : String(error),
      code: cause?.code ?? null,
      cause: cause?.message ?? null,
    });
    await new Promise((resolve) => setTimeout(resolve, 400));
    return request();
  }
}

/** كود خطأ الشبكة (ENOTFOUND / ETIMEDOUT / TIMEOUT ...). */
export function failureCode(error: unknown): string | null {
  if (!(error instanceof Error)) return null;
  const cause = (error as Error & { cause?: { code?: string } }).cause;
  if (cause?.code) return cause.code;
  if (error.name === "TimeoutError" || error.name === "AbortError") return "TIMEOUT";
  return null;
}

/** عميل Supabase على عنوان محدد (يُستخدم في التشخيص على مشروع بديل بنفس المفتاح). */
export function createSupabaseClient(url: string): SupabaseClient | null {
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false }, global: { fetch: resilientFetch } });
}

export const supabase = hasSupabaseEnv ? createSupabaseClient(resolvedUrl) : null;

/** هوست Supabase الفعلي (بدون أي سر) — للتشخيص. */
export function supabaseHost(): string | null {
  return normalizedUrl ? new URL(normalizedUrl).host : null;
}

/** هل قيمة NEXT_PUBLIC_SUPABASE_URL في الشكل الصحيح؟ */
export function validateSupabaseUrl(): { valid: boolean; problems: string[] } {
  const problems: string[] = [];
  if (!rawUrl) {
    problems.push("NEXT_PUBLIC_SUPABASE_URL فاضي.");
  } else {
    if (runtimeRawUrl && runtimeRawUrl !== runtimeRawUrl.trim()) problems.push("القيمة فيها مسافة/سطر جديد.");
    if (runtimeRawUrl && /^["'\x60]|["'\x60]$/.test(runtimeRawUrl)) problems.push("القيمة فيها علامات تنصيص.");
    if (!/^https:\/\/[a-z0-9]{20}\.supabase\.co$/i.test(rawUrl)) {
      problems.push("القيمة لازم تكون بالشكل: https://<project-ref>.supabase.co فقط (بدون /rest/v1 وبدون سلاش في الآخر).");
    }
    if (urlRef && urlRef.length !== 20) problems.push("اسم المشروع في الـ URL طوله " + urlRef.length + " حرف (المطلوب 20).");
  }
  if (!key) problems.push("NEXT_PUBLIC_SUPABASE_ANON_KEY فاضي.");
  return { valid: problems.length === 0, problems };
}
