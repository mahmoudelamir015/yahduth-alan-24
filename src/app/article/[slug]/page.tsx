import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleActions } from "@/components/news/article-actions";
import { ArticleContent } from "@/components/news/article-content";
import { NewsImage } from "@/components/news/news-image";
import { ReadingProgress } from "@/components/news/reading-progress";
import { ArticleViewTracker } from "@/components/news/article-view-tracker";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { CommentSection } from "@/components/news/comment-section";
import { AdSlot } from "@/components/ads/ad-slot";
import { adsForPlacement } from "@/lib/ads";
import { latest } from "@/lib/news";
import { cachedBySlug } from "@/lib/cached-news";
import { supabase } from "@/lib/supabase";

/** ISR: كاش 60 ثانية للمقالة (وشريط التحميل يبقى في loading.tsx). */
export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const item = await cachedBySlug((await params).slug);
  // notFound هنا (مش في الصفحة) عشان الحالة تطلع 404 صح. لما بنرميها من الصفحة
  // بعد ما الرد بدأ يتمرّر، Next بيرجّع 200 مع صفحة "غير موجود" — soft 404
  // بيضر السيو واللينكات القديمة.
  if (!item) notFound();
  const url = `/article/${encodeURIComponent(item.slug)}`;
  const images = item.cover_image_url ? [{ url: item.cover_image_url, alt: item.cover_image_alt ?? item.title }] : undefined;
  return {
    title: item.title,
    description: item.excerpt ?? undefined,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      url,
      title: item.title,
      description: item.excerpt ?? undefined,
      publishedTime: item.published_at ?? undefined,
      images,
    },
    twitter: { card: images ? "summary_large_image" : "summary", title: item.title, description: item.excerpt ?? undefined, images: images?.map((i) => i.url) },
  };
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  // جلب متوازي: المقال + المقالات ذات الصلة + التعليقات المعتمدة — كلها مرة واحدة.
  const [, article] = await Promise.all([params, cachedBySlug((await params).slug)]);
  if (!article) notFound();
  // جلب متوازي: ذات صلة + تعليقات + إعلان الشريط الجانبي (لو موجود).
  const [relatedAll, commentsResult, sidebarAds] = await Promise.all([
    latest(6),
    supabase
      ? supabase
          .from("comments")
          .select("id, author_name, content, created_at")
          .eq("article_id", article.id)
          .eq("status", "approved")
          .order("created_at", { ascending: false })
          .limit(50)
      : Promise.resolve({ data: [] }),
    adsForPlacement("sidebar"),
  ]);
  const related = relatedAll.filter((item) => item.id !== article.id && item.category?.slug === article.category?.slug).slice(0, 3);
  const { data: comments } = commentsResult;

  return (
    <main id="main" className="container-site py-8">
      <ArticleViewTracker articleId={article.id} />
      <ReadingProgress />
      <Breadcrumbs items={[{ label: "الرئيسية", href: "/" }, ...(article.category ? [{ label: article.category.name, href: `/category/${article.category.slug}` }] : []), { label: article.title }]} />
      <div className={`mt-5 grid gap-6 lg:grid-cols-[auto,minmax(0,1fr)${sidebarAds.length > 0 ? ",300px" : ""}]`}>
        <ArticleActions title={article.title} articleId={article.id} />
        <article className="min-w-0">
          <p className="font-bold text-primary">{article.category?.name}</p>
          <h1 className="mt-2 font-heading text-3xl font-extrabold leading-relaxed md:text-5xl">{article.title}</h1>
          {article.excerpt && <p className="mt-4 text-lg leading-8 text-muted-foreground">{article.excerpt}</p>}
          {article.cover_image_url && (
            <figure className="mt-6">
              <NewsImage
                src={article.cover_image_url}
                alt={article.cover_image_alt ?? article.title}
                width={1200}
                height={675}
                priority
                className="aspect-video w-full rounded-xl"
              />
              {article.image_caption && (
                <figcaption className="mt-2 text-sm leading-7 text-muted-foreground">{article.image_caption}</figcaption>
              )}
            </figure>
          )}
          <ArticleContent value={article.content} adSlot={<AdSlot placement="in_article" />} adAfterParagraph={2} />
        </article>
        {sidebarAds.length > 0 && (
          <aside className="hidden lg:block" aria-label="إعلان">
            <div className="sticky top-24">
              <AdSlot placement="sidebar" />
            </div>
          </aside>
        )}
      </div>
      <section className="mt-12">
        <h2 className="section-title">مقالات ذات صلة</h2>
        <div className="mt-4 grid gap-5 sm:grid-cols-3">
          {related.map((item) => (
            <Link className="rounded-xl border border-border bg-card p-4 font-bold leading-relaxed transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg" key={item.id} href={`/article/${item.slug}`}>
              {item.title}
            </Link>
          ))}
        </div>
      </section>
      <CommentSection articleId={article.id} comments={(comments ?? []).map((comment) => ({ id: comment.id, authorName: comment.author_name, content: comment.content, createdAt: comment.created_at }))} />
    </main>
  );
}
