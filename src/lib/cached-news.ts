import { unstable_cache } from "next/cache";
import { latest, breaking, bySlug, headline, categories, ARTICLES_TAG, CATEGORIES_TAG, type Article, type Category } from "./news";

/**
 * نسخ كاش من news functions بعلامة "articles".
 *
 * المنطق: لما لوحة التحكم تنفّذ publish/update/delete/archive، بتستدعي
 * /api/revalidate اللي بينفّذ revalidateTag("articles") → الصفحات اللي
 * استخدمت الـ cached versions دي بتتجدد فوراً (مش بعد 60 ثانية).
 *
 * الـ unstable_cache في Next.js بتربط cache الـ function بعلامة؛ لما نمسح
 * العلامة، كل الـ cache entries المرتبطة بيتمسح تلقائياً.
 *
 * الـ functions الأصلية (latest/breaking/bySlug) تفضل متاحة بدون cache
 * للاستخدامات اللي محتاجة data طازة دايماً (مثلاً API routes).
 */

export const cachedLatest = (limit = 12): Promise<Article[]> =>
  unstable_cache(() => latest(limit), ["articles-latest", String(limit)], { tags: [ARTICLES_TAG], revalidate: 60 })();

export const cachedBreaking = (): Promise<Article[]> =>
  unstable_cache(() => breaking(), ["articles-breaking"], { tags: [ARTICLES_TAG], revalidate: 60 })();

export const cachedHeadline = (): Promise<Article | null> =>
  unstable_cache(() => headline(), ["articles-headline"], { tags: [ARTICLES_TAG], revalidate: 60 })();

export const cachedBySlug = (slug: string): Promise<Article | null> =>
  unstable_cache(() => bySlug(slug), ["articles-by-slug", slug], { tags: [ARTICLES_TAG], revalidate: 60 })();

/** الأقسام النشطة — cached تحت tag "categories" عشان تظهر فوراً بعد أي تعديل. */
export const cachedCategories = (): Promise<Category[]> =>
  unstable_cache(() => categories(), ["categories-active"], { tags: [CATEGORIES_TAG], revalidate: 300 })();
