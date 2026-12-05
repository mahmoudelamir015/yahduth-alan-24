import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleCard } from "@/components/news/article-card";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { AdSlot } from "@/components/ads/ad-slot";
import { adsForPlacement } from "@/lib/ads";
import { byCategory } from "@/lib/news";

/** ISR: كاش 60 ثانية لصفحة القسم. */
export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const data = await byCategory(slug);
  // 404 حقيقي للقسم غير الموجود (كان بيرجّع 200 بصفحة فاضية).
  if (!data.category) notFound();
  return { title: data.category.name, description: data.category.description ?? undefined, alternates: { canonical: `/category/${encodeURIComponent(data.category.slug)}` } };
}

export default async function CategoryPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ page?: string }> }) {
  const { slug } = await params;
  const { page } = await searchParams;
  const current = Math.max(1, Number(page) || 1);
  const data = await byCategory(slug, current);
  const sidebarAds = await adsForPlacement("sidebar");
  if (!data.category) notFound();
  const pages = Math.max(1, Math.ceil(data.count / 10));
  // شريط الترقيم يظهر فقط لو فيه أكثر من صفحة واحدة (كان بيظهر "1 / 1" في مكان فاضي).
  const showPager = pages > 1;

  return (
    <main id="main" className="container-site py-8">
      <Breadcrumbs items={[{ label: "الرئيسية", href: "/" }, { label: data.category.name }]} />
      <h1 className="section-title mt-3">{data.category.name}</h1>
      {data.category.description && <p className="mt-3 text-muted-foreground">{data.category.description}</p>}
      <div className={`mt-6 grid gap-5 ${sidebarAds.length > 0 ? "lg:grid-cols-[minmax(0,1fr),300px]" : ""}`}>
        <div className={`grid gap-5 ${sidebarAds.length > 0 ? "sm:grid-cols-2 xl:grid-cols-3" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
          {data.items.map((article) => <ArticleCard key={article.id} article={article} />)}
        </div>
        {sidebarAds.length > 0 && (
          <aside className="hidden lg:block" aria-label="إعلان">
            <div className="sticky top-24">
              <AdSlot placement="sidebar" />
            </div>
          </aside>
        )}
      </div>
      {showPager && (
        <nav aria-label="صفحات القسم" className="mt-8 flex justify-center gap-3">
          {current > 1 && <Link className="rounded border px-4 py-2" href={`/category/${slug}?page=${current - 1}`}>السابق</Link>}
          <span className="px-4 py-2">{current} / {pages}</span>
          {current < pages && <Link className="rounded border px-4 py-2" href={`/category/${slug}?page=${current + 1}`}>التالي</Link>}
        </nav>
      )}
    </main>
  );
}
