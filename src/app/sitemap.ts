import type { MetadataRoute } from "next";
import { latest } from "@/lib/news";

/** ISR: إعادة بناء خريطة الموقع كل 60 ثانية. */
export const revalidate = 60;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "https://yahdothalan24.com";
  const articles = await latest(100);
  const articleUrls: MetadataRoute.Sitemap = articles.map((article) => ({
    url: `${base}/article/${article.slug}`,
    lastModified: article.published_at ? new Date(article.published_at) : new Date(),
  }));
  return [{ url: base, lastModified: new Date() }, ...articleUrls];
}
