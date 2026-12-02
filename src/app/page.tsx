import Link from "next/link";
import { ArticleCard } from "@/components/news/article-card";
import { NewsImage } from "@/components/news/news-image";
import { cachedBreaking, cachedHeadline, cachedLatest } from "@/lib/cached-news";

/** ISR: كاش 60 ثانية — الصفحة تُجلب من السيرفر بدل ما تكون فاضية في الـ build. */
export const revalidate = 60;

export default async function HomePage() {
  // جلب متوازي: breaking + headline + latest — كلها مرة واحدة.
  const [urgent, headline, articles] = await Promise.all([cachedBreaking(), cachedHeadline(), cachedLatest(12)]);
  // لو فيه headline مختار → نحطه في الـ hero الكبير، والعاجل يبقى تاني تحته.
  // لو مفيش headline → العاجل ياخد الـ hero slot زي قبل.
  const hero = headline ?? urgent[0] ?? null;
  const showUrgentBelow = headline ? urgent[0] && urgent[0].id !== headline.id : false;

  return (
    <main id="main" className="container-site py-8 md:py-12">
      {hero && (
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-l from-[#39111d] via-[#642033] to-[#7a2a3f] text-white shadow-[0_18px_50px_rgba(74,23,37,0.16)] md:grid md:grid-cols-[1.2fr_1fr]">
          <div aria-hidden className="absolute -left-20 -top-24 h-56 w-56 rounded-full bg-white/5 blur-3xl" />
          <div className="relative p-6 md:p-10">
            <p className="flex items-center gap-2 text-sm font-bold text-white/90">
              <span className="relative h-2 w-2 flex-none rounded-full bg-[#ffc6b8]">
                <span className="absolute -inset-1 animate-ping rounded-full border border-[#ffc6b8]/70" />
              </span>
              {headline ? "مانشيت" : "عاجل الآن"}
            </p>
            <h1 className="relative mt-3 max-w-4xl font-heading text-2xl font-extrabold leading-relaxed md:text-4xl">
              <Link href={`/article/${hero.slug}`} className="decoration-white/40 underline-offset-4 transition-colors duration-200 hover:underline">
                {hero.title}
              </Link>
            </h1>
            {hero.excerpt && <p className="relative mt-4 max-w-2xl text-base leading-8 text-white/80 md:text-lg">{hero.excerpt}</p>}
          </div>
          {hero.cover_image_url && (
            <div className="relative hidden md:block">
              <NewsImage
                src={hero.cover_image_url}
                alt={hero.cover_image_alt ?? hero.title}
                width={800}
                height={520}
                priority
                className="h-full w-full object-cover"
              />
              {hero.image_caption && (
                <p className="absolute bottom-2 left-2 right-2 rounded bg-black/55 px-2 py-1 text-xs text-white">
                  {hero.image_caption}
                </p>
              )}
            </div>
          )}
        </section>
      )}

      {showUrgentBelow && urgent[0] && (
        <section className="mt-4 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-900">
          <span className="mt-1 inline-flex shrink-0 items-center rounded bg-red-700 px-2 py-0.5 text-xs font-extrabold text-white">عاجل</span>
          <Link href={`/article/${urgent[0].slug}`} className="font-bold leading-relaxed hover:underline">
            {urgent[0].title}
          </Link>
        </section>
      )}

      {articles.length > 0 && (
        <section className="mt-10">
          <h2 className="section-title">آخر الأخبار</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {articles.map((article, index) => (
              <ArticleCard article={article} priority={index < 2 && article.id !== hero?.id} key={article.id} />
            ))}
          </div>
        </section>
      )}

      {articles.length === 0 && !hero && (
        <p className="py-16 text-center text-muted-foreground">لا توجد أخبار منشورة حالياً.</p>
      )}
    </main>
  );
}
