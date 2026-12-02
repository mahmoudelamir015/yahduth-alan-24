import { supabase } from "@/lib/supabase";

export interface Category { id: string; slug: string; name: string; description: string | null }
export interface Author { id: string; full_name: string | null; avatar_url: string | null; job_title: string | null }
export interface Article {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  content: unknown;
  cover_image_url: string | null;
  cover_image_alt: string | null;
  /** Caption / تعليق قصير على الصورة البارزة — يظهر تحت الصورة في المقال (migration 0024). */
  image_caption: string | null;
  /** هل المقال "رئيسي/مانشيت" (يظهر في slot خاص بالـ homepage). */
  is_headline: boolean;
  published_at: string | null;
  is_breaking: boolean;
  view_count: number;
  category: Category | null;
  author: Author | null;
}
export interface AppearanceSettings { header_bg: string; primary: string; breaking_bg: string; show_author_card: boolean }
export interface SiteSettings { logo_url: string | null; breaking_enabled: boolean; search_enabled: boolean; search_placeholder: string; appearance: AppearanceSettings }
export interface MaintenanceState { enabled: boolean; reason: string | null; expectedAt: string | null }

/**
 * أعمدة العلاقات المشتركة.
 *
 * ⚠️ لازم نحدد الـ FK بالاسم في علاقة الكاتب: بعد migration 0016 بقى في
 * علاقتين بين articles و profiles — author_id و trashed_by. فأي embed
 * باسم الجدول فقط بيرجع PostgREST PGRST201 (more than one relationship).
 * النتيجة: latest/breaking/before كانت بترجع فاضية والصفحة الرئيسية تقول
 * «لا توجد أخبار منشورة» رغم إن المقالات موجودة.
 *
 * job_title مش موجود في public_authors (الـ view فيه id, full_name, avatar_url)،
 * فبيتم تجاهله وإرجاع Author.job_title = null.
 */
const fields = "id,slug,title,excerpt,content,cover_image_url,cover_image_alt,image_caption,is_headline,published_at,is_breaking,view_count,category:categories(id,slug,name,description),author:public_authors!articles_author_id_fkey(id,full_name,avatar_url)";
const fallbackSettings: SiteSettings = { logo_url: null, breaking_enabled: true, search_enabled: true, search_placeholder: "ابحث في الأخبار", appearance: { header_bg: "#ffffff", primary: "#fb133a", breaking_bg: "#fdfbf7", show_author_card: true } };

function rows(data: unknown): Article[] { return Array.isArray(data) ? data as Article[] : []; }
function published<T>(request: T): T { return request; }

/** الحد الزمني للنشر: يُقارن بـ timestamptz في Postgres (مستقل عن منطقة السيرفر الزمنية). */
function publishCutoff(): string { return new Date().toISOString(); }

/** اسم الـ tag اللي بيتربط بكل fetch للمقالات — بنستخدمه مع revalidateTag('articles'). */
export const ARTICLES_TAG = "articles";

/** tag الأقسام — أي تعديل في لوحة التحكم بيمسحه فيظهر القسم الجديد في القائمة فوراً. */
export const CATEGORIES_TAG = "categories";

/**
 * الأقسام النشطة اللي بتظهر في قائمة الموقع.
 *
 * قبل كده القائمة كانت ثابتة في src/config/nav.ts، فأي قسم جديد يتضاف من
 * لوحة التحكم مكانش بيظهر في الموقع أبداً — مهما عملنا revalidate.
 */
export async function categories(): Promise<Category[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("categories")
    .select("id,slug,name,description")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });
  if (error) {
    console.error("[categories] read failed:", error.message);
    return [];
  }
  return Array.isArray(data) ? (data as Category[]) : [];
}

export async function latest(limit = 12): Promise<Article[]> { if (!supabase) return []; const { data } = await published(supabase.from("articles").select(fields).eq("status", "published").lte("published_at", publishCutoff())).order("published_at", { ascending: false }).limit(limit); return rows(data); }
export async function publishedSitemapArticles(): Promise<{ slug: string; published_at: string | null }[]> {
  if (!supabase) return [];
  const pageSize = 500;
  const articles: { slug: string; published_at: string | null }[] = [];
  for (let from = 0; from < 49_999; from += pageSize) {
    const { data, error } = await supabase
      .from("articles")
      .select("slug, published_at")
      .eq("status", "published")
      .lte("published_at", publishCutoff())
      .order("published_at", { ascending: false })
      .range(from, Math.min(from + pageSize - 1, 49_998));
    if (error) {
      console.error("[sitemap] published article query failed:", error.message);
      break;
    }
    articles.push(...(data ?? []));
    if (!data || data.length < pageSize) break;
  }
  return articles;
}
export async function breaking(): Promise<Article[]> { if (!supabase) return []; const { data } = await published(supabase.from("articles").select(fields).eq("status", "published").lte("published_at", publishCutoff())).eq("is_breaking", true).order("published_at", { ascending: false }); return rows(data); }
/** الخبر الرئيسي / المانشيت — يظهر في الـ hero slot أعلى الصفحة الرئيسية. */
export async function headline(): Promise<Article | null> {
  if (!supabase) return null;
  const { data } = await published(supabase.from("articles").select(fields).eq("status", "published").lte("published_at", publishCutoff())).eq("is_headline", true).order("published_at", { ascending: false }).limit(1).maybeSingle();
  return data ? (data as unknown as Article) : null;
}
export async function siteSettings(): Promise<SiteSettings> { if (!supabase) return fallbackSettings; const { data } = await supabase.from("site_settings").select("logo_url, breaking_enabled, search_enabled, search_placeholder, appearance").eq("id", true).maybeSingle(); if (!data) return fallbackSettings; const appearance = data.appearance as Partial<AppearanceSettings> | null; return { ...(data as unknown as Omit<SiteSettings, "appearance">), appearance: { ...fallbackSettings.appearance, ...appearance } }; }
/**
 * حالة الصيانة من site_settings (migration 0019).
 * أي خطأ أو عمود غير موجود → الصيانة متوقفة (fail-open) عشان الموقع ميفضلش واقف.
 * بتستخدمها layout.tsx والـ proxy، و ISR 10s عشان التفعيل يظهر بسرعة.
 */
export async function maintenanceState(): Promise<MaintenanceState> {
  if (!supabase) return { enabled: false, reason: null, expectedAt: null };
  try {
    const { data, error } = await supabase
      .from("site_settings")
      .select("maintenance_enabled, maintenance_reason, maintenance_expected_at")
      .eq("id", true)
      .maybeSingle();
    if (error || !data) return { enabled: false, reason: null, expectedAt: null };
    const row = data as { maintenance_enabled?: boolean; maintenance_reason?: string | null; maintenance_expected_at?: string | null };
    return {
      enabled: row.maintenance_enabled === true,
      reason: row.maintenance_reason ?? null,
      expectedAt: row.maintenance_expected_at ?? null,
    };
  } catch {
    // أي استثناء (401/شبكة/عمود غير موجود) → الصيانة متوقفة. صفحات الصيانة
    // مش مكان نرجّع فيه 500، والموقع لازم يفضل مفتوح لو الإعداد مش قابل للقراءة.
    return { enabled: false, reason: null, expectedAt: null };
  }
}

/**
 * أعضاء هيئة التحرير النشطون فقط، مرتبين حسب display_order.
 * الجدول editorial_board (migration 0014) و RLS بيسمح بالقراءة للجميع.
 * لو عاد الجدول مش موجود أو فاضي → مصفوفة فاضية، والشريط بيختفي تلقائياً.
 */
export async function editorialBoardMembers(): Promise<{ id: string; name: string; position: string; bio: string | null; avatar_url: string | null }[]> {
  if (!supabase) return [];

  // المصدر الجديد: site_settings.editorial_board (JSONB) — migration 0031.
  const fromSettings = await supabase.from("site_settings").select("editorial_board").eq("id", true).maybeSingle();
  if (!fromSettings.error) {
    const raw = (fromSettings.data as { editorial_board?: unknown } | null)?.editorial_board;
    if (Array.isArray(raw)) {
      return raw
        .map((row) => row as Record<string, unknown>)
        .map((row) => ({
          id: typeof row.id === "string" ? row.id : String(row.name ?? ""),
          name: typeof row.name === "string" ? row.name.trim() : "",
          position: typeof row.position === "string" ? row.position.trim() : "",
          bio: typeof row.bio === "string" ? row.bio : null,
          avatar_url: typeof row.avatar_url === "string" ? row.avatar_url : null,
        }))
        .filter((row) => row.name.length > 0);
    }
  }

  // fallback: الجدول القديم (لو العمود الجديد لسه مش موجود في القاعدة).
  const { data, error } = await supabase.from("editorial_board").select("id,name,position,bio,avatar_url").eq("is_active", true).order("display_order", { ascending: true }).order("created_at", { ascending: true });
  if (error) {
    console.error("[editorial_board] read failed:", error.message);
    return [];
  }
  return Array.isArray(data) ? (data as { id: string; name: string; position: string; bio: string | null; avatar_url: string | null }[]) : [];
}
export async function bySlug(slug: string): Promise<Article | null> { if (!supabase) return null; const { data } = await published(supabase.from("articles").select(fields).eq("status", "published").lte("published_at", publishCutoff())).eq("slug", slug).maybeSingle(); return data ? data as unknown as Article : null; }
/**
 * مقالات قسم محدد + بيانات القسم + count للمقالات المنشورة.
 *
 * - الاستعلامان متوازيان: بنسأل عن القسم أولاً، ولو القسم مش موجود نرجّع empty
 *   فوراً. بنطلب الـ count والـ items في نفس query (count: "exact" بيرجع الـ total).
 */
export async function byCategory(slug: string, page = 1): Promise<{ items: Article[]; category: Category | null; count: number }> {
  if (!supabase) return { items: [], category: null, count: 0 };
  const from = (page - 1) * 10;
  const { data: category } = await supabase
    .from("categories")
    .select("id,slug,name,description")
    .eq("slug", slug)
    .maybeSingle();
  if (!category) return { items: [], category: null, count: 0 };
  const { data, count } = await published(
    supabase
      .from("articles")
      .select(fields, { count: "exact" })
      .eq("status", "published")
      .lte("published_at", publishCutoff())
      .eq("category_id", category.id)
      .order("published_at", { ascending: false })
      .range(from, from + 9),
  );
  return { items: rows(data), category: category as Category, count: count ?? 0 };
}
export async function authors(): Promise<Author[]> { if (!supabase) return []; const { data } = await supabase.from("public_authors").select("id,full_name,avatar_url").order("full_name"); return (Array.isArray(data) ? data : []) as Author[]; }
export async function byAuthor(id: string): Promise<{ author: Author | null; items: Article[] }> { if (!supabase) return { author: null, items: [] }; const { data: author } = await supabase.from("public_authors").select("id,full_name,avatar_url").eq("id", id).maybeSingle(); if (!author) return { author: null, items: [] }; const { data } = await published(supabase.from("articles").select(fields).eq("status", "published").lte("published_at", publishCutoff())).eq("author_id", id).order("published_at", { ascending: false }); return { author: author as Author, items: rows(data) }; }
export async function searchArticles(query: string, category?: string, date?: string): Promise<Article[]> { if (!supabase) return []; let request = published(supabase.from("articles").select(fields).eq("status", "published").lte("published_at", publishCutoff())).order("published_at", { ascending: false }).limit(30); if (query.trim()) request = request.textSearch("search_vector", query.trim(), { config: "arabic", type: "websearch" }); if (date) request = request.gte("published_at", `${date}T00:00:00.000Z`).lte("published_at", `${date}T23:59:59.999Z`); const { data } = await request; const all = rows(data); return category ? all.filter((article) => article.category?.slug === category) : all; }
