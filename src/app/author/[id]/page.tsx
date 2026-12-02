import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleCard } from "@/components/news/article-card";
import { AuthorCard } from "@/components/news/author-card";
import { byAuthor, siteSettings } from "@/lib/news";

interface AuthorPageProps { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: AuthorPageProps): Promise<Metadata> {
  const settings = await siteSettings();
  if (!settings.appearance.show_author_card) return {};
  const { author } = await byAuthor((await params).id);
  return author ? { title: author.full_name || "الكاتب" } : {};
}

export default async function AuthorPage({ params }: AuthorPageProps) {
  // جلب متوازي: إعدادات الموقع + بيانات الكاتب/مقالاته في نفس الوقت.
  const [settings, authorResult] = await Promise.all([
    siteSettings(),
    byAuthor((await params).id),
  ]);
  if (!settings.appearance.show_author_card) notFound();
  const { author, items } = authorResult;
  if (!author) notFound();

  return (
    <main id="main" className="container-site max-w-5xl py-10">
      <AuthorCard author={author} logoUrl={settings.logo_url} link={false} />
      <section className="mt-10">
        <h1 className="section-title">مقالات {author.full_name || "الكاتب"}</h1>
        {items.length > 0 ? <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{items.map((article) => <ArticleCard key={article.id} article={article} />)}</div> : <p className="mt-5 text-muted-foreground">لا توجد مقالات منشورة لهذا الكاتب حتى الآن.</p>}
      </section>
    </main>
  );
}
