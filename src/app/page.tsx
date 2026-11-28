import Link from "next/link";
import { ArticleCard } from "@/components/news/article-card";
import { breaking, latest } from "@/lib/news";

/** ISR: كاش 60 ثانية — الصفحة تُجلب من السيرفر بدل ما تكون فاضية في الـ build. */
export const revalidate = 60;

export default async function HomePage() {
  const [articles, urgent] = await Promise.all([latest(), breaking()]);

  return (
    <main id="main" className="container-site py-8 md:py-12">
      {urgent[0] && (
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-l from-[#39111d] via-[#642033] to-[#7a2a3f] p-6 text-white shadow-[0_18px_50px_rgba(74,23,37,0.16)] md:p-8">
          <div aria-hidden className="absolute -left-20 -top-24 h-56 w-56 rounded-full bg-white/5 blur-3xl" />
          <p className="relative flex items-center gap-2 text-sm font-bold text-white/90">
            <span className="relative h-2 w-2 flex-none rounded-full bg-[#ffc6b8]">
              <span className="absolute -inset-1 animate-ping rounded-full border border-[#ffc6b8]/70" />
            </span>
            عاجل الآن
          </p>
          <h1 className="relative mt-3 max-w-4xl font-heading text-2xl font-extrabold leading-relaxed md:text-4xl">
            <Link href={`/article/${urgent[0].slug}`} className="decoration-white/40 underline-offset-4 transition-colors duration-200 hover:underline">
              {urgent[0].title}
            </Link>
          </h1>
        </section>
      )}

      {articles.length > 0 && (
        <section className="mt-10">
          <h2 className="section-title">آخر الأخبار</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {articles.map((article, index) => (
              <ArticleCard article={article} priority={index < 2} key={article.id} />
            ))}
          </div>
        </section>
      )}

      {articles.length === 0 && !urgent[0] && (
        <p className="py-16 text-center text-muted-foreground">لا توجد أخبار منشورة حالياً.</p>
      )}
    </main>
  );
}
