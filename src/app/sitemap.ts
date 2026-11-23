import type { MetadataRoute } from "next";
import { latest } from "@/lib/news";
import { publishedPages } from "@/lib/pages";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "https://yahdothalan24.com";
  const [articles, pages] = await Promise.all([latest(100), publishedPages()]);
  const articleUrls: MetadataRoute.Sitemap = articles.map((article) => ({
    url: `${base}/article/${article.slug}`,
    lastModified: article.published_at ? new Date(article.published_at) : new Date(),
  }));
  const pageUrls: MetadataRoute.Sitemap = pages.map((page) => ({
    url: `${base}/pages/${page.slug}`,
    lastModified: page.updated_at ? new Date(page.updated_at) : new Date(),
  }));
  return [{ url: base, lastModified: new Date() }, ...articleUrls, ...pageUrls];
}
