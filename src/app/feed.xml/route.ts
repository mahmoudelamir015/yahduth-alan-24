import { latest } from "@/lib/news";

export const revalidate = 60;

function escapeXml(value: string): string {
  return value.replace(/[<>&'\"]/g, (character) => ({
    "<": "&lt;",
    ">": "&gt;",
    "&": "&amp;",
    "'": "&apos;",
    '"': "&quot;",
  })[character] ?? character);
}

export async function GET() {
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://yahdothalan24.com").replace(/\/$/, "");
  const articles = await latest(50);
  const items = articles.map((article) => `
    <item>
      <title>${escapeXml(article.title)}</title>
      <link>${base}/article/${encodeURIComponent(article.slug)}</link>
      <guid isPermaLink="true">${base}/article/${encodeURIComponent(article.slug)}</guid>
      <description>${escapeXml(article.excerpt ?? "")}</description>
      ${article.published_at ? `<pubDate>${new Date(article.published_at).toUTCString()}</pubDate>` : ""}
    </item>`).join("");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
    <rss version="2.0"><channel>
      <title>يحدث الآن 24</title>
      <link>${base}</link>
      <description>آخر أخبار يحدث الآن 24</description>
      <language>ar-eg</language>${items}
    </channel></rss>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
    },
  });
}