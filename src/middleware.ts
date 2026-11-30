import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * وضع الصيانة — طبقة Middleware (Edge).
 *
 * ليه هنا وليس في layout؟ layout بتتحسب مع كل route، فلو عملنا redirect فيه
 * هيحصل loop (صفحة الصيانة نفسها inside layout). الـ proxy يجي قبل أي route،
 * فبنوجّه كل الطلبات لـ /maintenance ما عدا:
 *   /maintenance نفسه، /api/*، /_next/*، وأي ملف ثابت (favicon, robots...).
 *
 * Fail-open: أي خطأ في قراءة الإعداد أو بطء فـ Supabase → الموقع يفضل شغال.
 * ISR 15 ثانية: التفعيل/الإيقاف يظهر خلال ثوانٍ مش 60.
 */
const SETTINGS_TTL_MS = 15_000;
const FAILURE_BACKOFF_MS = 60_000;

type Cache = { enabled: boolean; expiresAt: number };

const globalForMaintenance = globalThis as unknown as { __maintenanceCache?: Cache };

const PUBLIC_FILE = /\.[a-z0-9]+$/i;

async function readMaintenanceEnabled(): Promise<boolean> {
  const url = process.env["NEXT_PUBLIC_SUPABASE_URL"];
  const key = process.env["NEXT_PUBLIC_SUPABASE_ANON_KEY"];
  if (!url || !key) return false;

  const response = await fetch(
    `${url.replace(/\/$/, "")}/rest/v1/site_settings?select=maintenance_enabled&id=eq.true&limit=1`,
    {
      headers: { apikey: key, Authorization: `Bearer ${key}`, Accept: "application/json" },
      signal: AbortSignal.timeout(2500),
      cache: "no-store",
    },
  );
  if (!response.ok) throw new Error(`settings ${response.status}`);
  const rows = (await response.json()) as Array<{ maintenance_enabled?: boolean }>;
  return rows[0]?.maintenance_enabled === true;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // بتمرّر المسار للـ layout عشان يخفي الهيدر/الفوتر على صفحة الصيانة.
  const passThrough = () => {
    const headers = new Headers(request.headers);
    headers.set("x-pathname", pathname);
    return NextResponse.next({ request: { headers } });
  };

  if (
    pathname.startsWith("/maintenance") ||
    pathname.startsWith("/api/") ||
    pathname.startsWith("/_next/") ||
    pathname === "/favicon.ico" ||
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml" ||
    PUBLIC_FILE.test(pathname)
  ) {
    return passThrough();
  }

  const now = Date.now();
  const cached = globalForMaintenance.__maintenanceCache;
  let enabled: boolean;

  if (cached && cached.expiresAt > now) {
    enabled = cached.enabled;
  } else {
    try {
      enabled = await readMaintenanceEnabled();
      globalForMaintenance.__maintenanceCache = { enabled, expiresAt: now + SETTINGS_TTL_MS };
    } catch {
      enabled = cached?.enabled ?? false;
      globalForMaintenance.__maintenanceCache = { enabled, expiresAt: now + FAILURE_BACKOFF_MS };
    }
  }

  if (!enabled) return passThrough();

  const target = request.nextUrl.clone();
  target.pathname = "/maintenance";
  target.search = "";
  const response = NextResponse.redirect(target, 307);
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
