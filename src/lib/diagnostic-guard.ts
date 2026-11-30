import { createHash, timingSafeEqual } from "node:crypto";

/**
 * حماية endpoints التشخيص في Production.
 *
 * القاعدة:
 *   • في Development/Test → مفتوحة دايماً (أدوات التطوير تحتاجها).
 *   • في Production → لازم التوكن الصحيح في الهيدر:
 *        x-diagnose-token: <value of DIAGNOSE_TOKEN>
 *     أو  Authorization: Bearer <value of DIAGNOSE_TOKEN>
 *     أو  ?token=<value of DIAGNOSE_TOKEN>
 *
 * DIAGNOSE_TOKEN متغيّر سري (Secret) في Vercel — لا يُسجّل في الكود ولا في اللوجز.
 * عدم ضبط المتغير في Production = إغلاق الـ endpoint (fail-closed) وليس فتحه.
 */

/** هل نعتبر البيئة إنتاجية؟ (Vercel يحقن VERCEL_ENV = production/preview/development). */
export function isProductionRuntime(): boolean {
  return (
    process.env["VERCEL_ENV"] === "production" ||
    process.env["NODE_ENV"] === "production"
  );
}

function expectedToken(): string {
  return (process.env["DIAGNOSE_TOKEN"] ?? "").trim();
}

/** المقارنة بزمن ثابت حتى لا يُستنتج التوكن من فروق التوقيت. */
function safeEqual(a: string, b: string): boolean {
  const hashA = createHash("sha256").update(a).digest();
  const hashB = createHash("sha256").update(b).digest();
  return timingSafeEqual(hashA, hashB);
}

function providedToken(request: Request): string {
  const url = new URL(request.url);
  const query = url.searchParams.get("token");
  if (query) return query.trim();

  const header = request.headers.get("x-diagnose-token");
  if (header) return header.trim();

  const authorization = request.headers.get("authorization");
  if (authorization?.toLowerCase().startsWith("bearer ")) return authorization.slice(7).trim();

  return "";
}

export interface GuardResult {
  allowed: boolean;
  response?: Response;
}

/**
 * يرجع { allowed: true } لو الطلب مسموح، أو استجابة 404 جاهزة.
 * نستخدم 404 (مش 401/403) حتى لا نكشف وجود الـ endpoint في Production.
 */
export function guardDiagnosticEndpoint(request: Request): GuardResult {
  if (!isProductionRuntime()) return { allowed: true };

  const expected = expectedToken();
  const received = providedToken(request);

  if (expected && received && safeEqual(received, expected)) return { allowed: true };

  return {
    allowed: false,
    response: new Response(JSON.stringify({ error: "Not Found" }), {
      status: 404,
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
    }),
  };
}
