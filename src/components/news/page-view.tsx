import type { Metadata } from "next";
import { ContactForm } from "@/components/news/contact-form";
import { EditorialBoard } from "@/components/layout/editorial-board";
import { AuthorCard } from "@/components/news/author-card";
import { authors, editorialBoardMembers, siteSettings } from "@/lib/news";
import { sanitizePageHtml } from "@/lib/sanitize";
import type { SitePage } from "@/lib/pages";

interface PageViewProps {
  page: SitePage;
  /** شريط هيئة التحرير يُضاف تلقائياً في صفحة "من نحن" فقط. */
  showEditorialBoard?: boolean;
}

export async function pageMetadata(page: SitePage): Promise<Metadata> {
  return { title: page.title };
}

/** عرض موحّد لصفحة ديناميكية من جدول pages. */
export async function PageView({ page, showEditorialBoard = false }: PageViewProps) {
  const settings = showEditorialBoard ? await siteSettings() : null;
  const boardMembers = showEditorialBoard ? await editorialBoardMembers() : [];
  const boardAuthors = showEditorialBoard && settings?.appearance.show_author_card ? await authors() : [];
  const safeContent = sanitizePageHtml(page.content);

  return (
    <main id="main" className="container-site max-w-3xl py-10">
      <h1 className="section-title">{page.title}</h1>
      <div
        className="prose-article mt-6 [&_p]:leading-8 [&_ul]:my-4 [&_li]:my-1 [&_h2]:text-xl [&_h3]:text-lg"
        dangerouslySetInnerHTML={{ __html: safeContent }}
      />
      {settings && boardMembers.length > 0 && (
        <div className="mt-10">
          <h2 className="section-title text-lg md:text-xl">هيئة التحرير</h2>
          {/* نسخة ظاهرة على الموبايل أيضاً داخل صفحة "من نحن" */}
          <div className="mt-4">
            <EditorialBoard members={boardMembers} alwaysVisible />
          </div>
          {boardAuthors.length > 0 && (
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {boardAuthors.map((author) => <AuthorCard key={author.id} author={author} logoUrl={settings.logo_url} />)}
            </div>
          )}
        </div>
      )}
      {page.slug === "contact" && (
        <section aria-labelledby="contact-form-title" className="mt-10">
          <h2 id="contact-form-title" className="section-title text-lg md:text-xl">أرسل رسالة</h2>
          <ContactForm />
        </section>
      )}
    </main>
  );
}
