import { supabase } from "@/lib/supabase";

export interface SitePage {
  slug: string;
  title: string;
  content: string;
  updated_at: string;
}

interface PageRow {
  slug: string;
  title: string;
  content: string | null;
  updated_at: string;
}

const FIELDS = "slug,title,content,updated_at";

/**
 * الصفحات الأساسية الظاهرة في النافبار/الفوتر. لو لم تُطبَّق هجرة 0008 على قاعدة
 * البيانات (أو تعذر الاتصال) بنعرض محتوى مبدئي بدل 404 — ويبقى النص القادم من
 * لوحة التحكم هو الأولوية بمجرد إضافة الصفحة في جدول pages.
 */
export const CORE_PAGES: Record<string, SitePage> = {
  about: {
    slug: "about",
    title: "من نحن",
    content:
      '<p>«يحدث الآن 24» منصة إخبارية عربية تقدم متابعة واضحة ومتواصلة للأخبار المحلية والعالمية، بمهنية وحياد وبسرعة في التغطية.</p><p>نحرص على أن يكون الخبر موثوقاً وأن تكون القراءة مريحة، ونعمل على مدار الساعة لتغطية ما يحدث الآن.</p>',
    updated_at: "",
  },
  contact: {
    slug: "contact",
    title: "اتصل بنا",
    content: '<p>يسعدنا تواصلك معنا. أرسل رسالتك من النموذج بالأسفل وسنرد عليك في أقرب وقت.</p>',
    updated_at: "",
  },
  privacy: {
    slug: "privacy",
    title: "سياسة الخصوصية",
    content:
      '<p>نحترم خصوصيتك ولا نستخدم بياناتك إلا لتقديم الخدمة وتحسينها. لا نشارك بياناتك مع طرف ثالث لأغراض تجارية.</p>',
    updated_at: "",
  },
  terms: {
    slug: "terms",
    title: "شروط الاستخدام",
    content: '<p>استخدام الموقع يعني الموافقة على هذه الشروط وعلى حقوق نشر المحتوى.</p>',
    updated_at: "",
  },
};

/** الصفحة المنشورة فقط — أي صفحة مخفية أو غير موجودة ترجع null (← 404). */
export async function publishedPage(slug: string): Promise<SitePage | null> {
  if (!supabase) return null;
  const { data } = await supabase
    .from("pages")
    .select(FIELDS)
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();
  if (!data) return CORE_PAGES[slug] ?? null;
  const row = data as unknown as PageRow;
  return { slug: row.slug, title: row.title, content: row.content ?? "", updated_at: row.updated_at };
}

/** كل الصفحات المنشورة (لخريطة الموقع). */
export async function publishedPages(): Promise<SitePage[]> {
  if (!supabase) return [];
  const { data } = await supabase
    .from("pages")
    .select(FIELDS)
    .eq("is_published", true)
    .order("slug", { ascending: true });
  if (!Array.isArray(data)) return [];
  return (data as unknown as PageRow[]).map((row) => ({ slug: row.slug, title: row.title, content: row.content ?? "", updated_at: row.updated_at }));
}
