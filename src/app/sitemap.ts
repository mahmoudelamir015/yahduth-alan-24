import type { MetadataRoute } from "next";
import { publishedSitemapArticles, categories } from "@/lib/news";

/** ISR: إعادة بناء خريطة الموقع كل 60 ثانية. */
export const revalidate = 60;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "https://yahdothalan24.com";
  const articles = await publishedSitemapArticles();
  const articleUrls: MetadataRoute.Sitemap = articles.map((article) => ({
    url: `${base}/article/${article.slug}`,
    lastModified: article.published_at ? new Date(article.published_at) : new Date(),
  }));
  // صفحات الأقسام النشطة — كانت ناقصة من الخريطة تماماً.
  const categoryUrls: MetadataRoute.Sitemap = (await categories()).map((category) => ({
    url: `${base}/category/${category.slug}`,
    lastModified: new Date(),
  }));
  return [{ url: base, lastModified: new Date() }, ...categoryUrls, ...articleUrls];
}
