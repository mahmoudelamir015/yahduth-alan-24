export function NewsLoading({ title = "جارٍ تحميل الأخبار" }: { title?: string }) {
  return (
    <main id="main" className="container-site py-8 md:py-12" aria-busy="true" aria-label={title}>
      <div className="news-shimmer h-8 w-40 rounded" />
      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <article key={index} className="overflow-hidden rounded-xl border border-border/80 bg-card shadow-sm">
            <div className="news-shimmer aspect-video" />
            <div className="space-y-3 p-4 md:p-5">
              <div className="news-shimmer h-3 w-20 rounded" />
              <div className="news-shimmer h-5 w-full rounded" />
              <div className="news-shimmer h-5 w-4/5 rounded" />
              <div className="news-shimmer h-4 w-full rounded" />
              <div className="news-shimmer h-4 w-3/4 rounded" />
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
