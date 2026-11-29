import { promises as dns } from "node:dns";
import { NextResponse } from "next/server";
import { guardDiagnosticEndpoint } from "@/lib/diagnostic-guard";
import { failureCode, supabaseConfig, supabaseUrl } from "@/lib/supabase";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const PROBE_PATH = "/rest/v1/articles?select=id&limit=1";

/** تفكيك كامل لسبب فشل fetch (ENOTFOUND / ETIMEDOUT / UND_ERR_CONNECT_TIMEOUT). */
function explain(error: unknown): Record<string, unknown> {
  if (!(error instanceof Error)) return { message: String(error) };
  const cause = (error as Error & { cause?: { code?: string; message?: string; errno?: number; syscall?: string; hostname?: string } }).cause;
  return {
    name: error.name,
    message: error.message,
    code: failureCode(error),
    errno: cause?.errno ?? null,
    syscall: cause?.syscall ?? null,
    hostname: cause?.hostname ?? null,
    cause: cause?.message ?? null,
  };
}

async function probe(url: string): Promise<Record<string, unknown>> {
  const startedAt = Date.now();
  const target = `${url}${PROBE_PATH}`;
  try {
    const response = await fetch(target, {
      headers: {
        apikey: (process.env["NEXT_PUBLIC_SUPABASE_ANON_KEY"] ?? "").trim(),
        Authorization: `Bearer ${(process.env["NEXT_PUBLIC_SUPABASE_ANON_KEY"] ?? "").trim()}`,
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    const text = await response.text();
    return {
      target,
      ms: Date.now() - startedAt,
      status: response.status,
      ok: response.ok,
      contentType: response.headers.get("content-type"),
      bodyStart: text.slice(0, 200),
    };
  } catch (error) {
    return { target, ms: Date.now() - startedAt, ok: false, error: explain(error) };
  }
}

async function resolvable(host: string): Promise<Record<string, unknown>> {
  try {
    const addresses = await dns.lookup(host, { all: true });
    return { ok: true, addresses: addresses.map((entry) => `${entry.family === 6 ? "v6" : "v4"}:${entry.address}`) };
  } catch (error) {
    return { ok: false, error: explain(error) };
  }
}

/**
 * تشخيص شامل (بدون كشف أي مفتاح):
 *  1) صحة صيغة الـ URL المكتوب في Vercel (مسافات/تنصيص/مسار زيادة).
 *  2) DNS lookup للهوست المكتوب وللهوست المُستخدم فعلياً.
 *  3) fetch مباشر بـ apikey + Authorization ومعرفة السبب الحقيقي للفشل.
 *  4) اختبار على المشروع المعروف كـ fallback.
 *
 * الحماية: Development مفتوح؛ Production يحتاج DIAGNOSE_TOKEN (هيدر/بيرر/كويري).
 */
export async function GET(request: Request) {
  const guard = guardDiagnosticEndpoint(request);
  if (!guard.allowed) return guard.response;

  const configuredHost = supabaseConfig.normalizedUrl ? new URL(supabaseConfig.normalizedUrl).host : null;
  const resolvedHost = supabaseUrl ? new URL(supabaseUrl).host : null;

  const [configuredDns, resolvedDns, direct] = await Promise.all([
    configuredHost ? resolvable(configuredHost) : Promise.resolve({ ok: false, error: "no_configured_host" }),
    resolvedHost ? resolvable(resolvedHost) : Promise.resolve({ ok: false, error: "no_resolved_host" }),
    supabaseUrl ? probe(supabaseUrl) : Promise.resolve({ ok: false, error: "no_supabase_url" }),
  ]);

  // لو الهوست المكتوب مش موجود في DNS، جرّب المشروع المعروف بنفس المفتاح.
  const fallbackHost = "nlkfsychshqumedoeapa.supabase.co";
  const fallback = configuredHost && configuredHost !== fallbackHost && !configuredDns.ok ? await probe(`https://${fallbackHost}`) : null;

  const rows = typeof (direct as Record<string, unknown>).bodyStart === "string" ? String((direct as Record<string, unknown>).bodyStart) : "";
  const working = direct.ok;
  let reason: string = "ok";
  if (!supabaseUrl) reason = "missing_env";
  else if (!working) {
    const code = (direct.error as { code?: string } | undefined)?.code;
    reason = code === "ENOTFOUND" ? "dns_not_found" : code === "ETIMEDOUT" || code === "UND_ERR_CONNECT_TIMEOUT" ? "timeout" : "fetch_failed";
  }

  return NextResponse.json({
    ok: working,
    reason,
    configured: {
      rawPresent: Boolean(supabaseConfig.normalizedUrl || process.env["NEXT_PUBLIC_SUPABASE_URL"]),
      host: configuredHost,
      looksMalformed: supabaseConfig.rawUrlLooksInvalid,
      urlRefLength: supabaseConfig.urlRef?.length ?? null,
      sameAsKeyRef: supabaseConfig.keyRef ? supabaseConfig.keyRef === supabaseConfig.urlRef : null,
    },
    effectiveHost: resolvedHost,
    autoCorrection: supabaseConfig.refMismatch ? { from: supabaseConfig.urlRef, to: supabaseConfig.correctedRef } : null,
    key: { kind: supabaseConfig.keyKind, length: supabaseConfig.keyLength, headerFormat: "apikey + Authorization: Bearer" },
    dns: { configured: configuredDns, effective: resolvedDns },
    directFetch: { ...direct, hasArticleIds: rows.includes('"id"') },
    fallbackProject: fallback,
    serverNow: new Date().toISOString(),
  });
}
