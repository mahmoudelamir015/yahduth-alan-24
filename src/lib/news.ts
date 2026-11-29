import { supabase } from "@/lib/supabase";

export interface Category { id: string; slug: string; name: string; description: string | null }
export interface Author { id: string; full_name: string | null; avatar_url: string | null; job_title: string | null }
export interface Article { id: string; slug: string; title: string; excerpt: string | null; content: unknown; cover_image_url: string | null; cover_image_alt: string | null; published_at: string | null; is_breaking: boolean; view_count: number; category: Category | null; author: Author | null }
export interface AppearanceSettings { header_bg: string; primary: string; breaking_bg: string; show_author_card: boolean }
export interface SiteSettings { logo_url: string | null; breaking_enabled: boolean; search_enabled: boolean; search_placeholder: string; appearance: AppearanceSettings }

const fields = "id,slug,title,excerpt,content,cover_image_url,cover_image_alt,published_at,is_breaking,view_count,category:categories(id,slug,name,description),author:public_authors(id,full_name,avatar_url,job_title)";
const fallbackSettings: SiteSettings = { logo_url: null, breaking_enabled: true, search_enabled: true, search_placeholder: "ابحث في الأخبار", appearance: { header_bg: "#ffffff", primary: "#fb133a", breaking_bg: "#fdfbf7", show_author_card: true } };

function rows(data: unknown): Article[] { return Array.isArray(data) ? data as Article[] : []; }
function published<T>(request: T): T { return request; }

/** الحد الزمني للنشر: يُقارن بـ timestamptz في Postgres (مستقل عن منطقة السيرفر الزمنية). */
function publishCutoff(): string { return new Date().toISOString(); }

export async function latest(limit = 12): Promise<Article[]> { if (!supabase) return []; const { data } = await published(supabase.from("articles").select(fields).eq("status", "published").lte("published_at", publishCutoff())).order("published_at", { ascending: false }).limit(limit); return rows(data); }
export async function breaking(): Promise<Article[]> { if (!supabase) return []; const { data } = await published(supabase.from("articles").select(fields).eq("status", "published").lte("published_at", publishCutoff())).eq("is_breaking", true).order("published_at", { ascending: false }); return rows(data); }
export async function siteSettings(): Promise<SiteSettings> { if (!supabase) return fallbackSettings; const { data } = await supabase.from("site_settings").select("logo_url, breaking_enabled, search_enabled, search_placeholder, appearance").eq("id", true).maybeSingle(); if (!data) return fallbackSettings; const appearance = data.appearance as Partial<AppearanceSettings> | null; return { ...(data as unknown as Omit<SiteSettings, "appearance">), appearance: { ...fallbackSettings.appearance, ...appearance } }; }

/**
 * أعضاء هيئة التحرير النشطون فقط، مرتبين حسب display_order.
 * الجدول editorial_board (migration 0014) و RLS بيسمح بالقراءة للجميع.
 * لو عاد الجدول مش موجود أو فاضي → مصفوفة فاضية، والشريط بيختفي تلقائياً.
 */
export async function editorialBoardMembers(): Promise<{ id: string; name: string; position: string; bio: string | null; avatar_url: string | null }[]> { if (!supabase) return []; const { data, error } = await supabase.from("editorial_board").select("id,name,position,bio,avatar_url").eq("is_active", true).order("display_order", { ascending: true }).order("created_at", { ascending: true }); if (error) { console.error("[editorial_board] read failed:", error.message); return []; } return Array.isArray(data) ? (data as { id: string; name: string; position: string; bio: string | null; avatar_url: string | null }[]) : []; }
export async function bySlug(slug: string): Promise<Article | null> { if (!supabase) return null; const { data } = await published(supabase.from("articles").select(fields).eq("status", "published").lte("published_at", publishCutoff())).eq("slug", slug).maybeSingle(); return data ? data as unknown as Article : null; }
export async function byCategory(slug: string, page = 1): Promise<{ items: Article[]; category: Category | null; count: number }> { if (!supabase) return { items: [], category: null, count: 0 }; const { data: category } = await supabase.from("categories").select("id,slug,name,description").eq("slug", slug).maybeSingle(); if (!category) return { items: [], category: null, count: 0 }; const from = (page - 1) * 10; const { data, count } = await published(supabase.from("articles").select(fields, { count: "exact" }).eq("status", "published").lte("published_at", publishCutoff())).eq("category_id", category.id).order("published_at", { ascending: false }).range(from, from + 9); return { items: rows(data), category: category as Category, count: count ?? 0 }; }
export async function authors(): Promise<Author[]> { if (!supabase) return []; const { data } = await supabase.from("public_authors").select("id,full_name,avatar_url,job_title").order("full_name"); return (Array.isArray(data) ? data : []) as Author[]; }
export async function byAuthor(id: string): Promise<{ author: Author | null; items: Article[] }> { if (!supabase) return { author: null, items: [] }; const { data: author } = await supabase.from("public_authors").select("id,full_name,avatar_url,job_title").eq("id", id).maybeSingle(); if (!author) return { author: null, items: [] }; const { data } = await published(supabase.from("articles").select(fields).eq("status", "published").lte("published_at", publishCutoff())).eq("author_id", id).order("published_at", { ascending: false }); return { author: author as Author, items: rows(data) }; }
export async function searchArticles(query: string, category?: string, date?: string): Promise<Article[]> { if (!supabase) return []; let request = published(supabase.from("articles").select(fields).eq("status", "published").lte("published_at", publishCutoff())).order("published_at", { ascending: false }).limit(30); if (query.trim()) request = request.textSearch("search_vector", query.trim(), { config: "arabic", type: "websearch" }); if (date) request = request.gte("published_at", `${date}T00:00:00.000Z`).lte("published_at", `${date}T23:59:59.999Z`); const { data } = await request; const all = rows(data); return category ? all.filter((article) => article.category?.slug === category) : all; }
