-- ============================================================================
-- Migration 0024: أعمدة جديدة + إصلاح صلاحيات GRANT لـ anon
-- ============================================================================
--
-- 1) إضافة عمودين على articles لتلبية متطلبات المنتج:
--    - image_caption: caption/تعليق قصير للصورة البارزة (يظهر تحت الصورة في المقال).
--    - is_headline: لتمييز خبر رئيسي/مانشيت (مختلف عن is_breaking — العاجل بيتجدد).
--
--    العمودين nullable بدون default حتى لا نأثر على الصفوف الموجودة؛ القيم
--    الافتراضية للواجهات (null = سلوك قديم) موجودة في lib/news.ts.
--
-- 2) إصلاح صلاحيات anon على comments و newsletter_subscribers:
--    الزوار مش قادرين يضيفوا تعليقات أو يشتركوا في النشرة (بيرجع "تعذر الحفظ").
--    السبب: عند anon GRANT SELECT فقط على كل الجداول (من 0004). الـ RLS
--    policies اسمحت بـ INSERT للـ anon لكن الـ GRANT الأساسي على مستوى الـ
--    table مش موجود → Postgres بيرفض بـ "permission denied for table".
--    الإصلاح: منح INSERT صراحةً على الجدولين.
-- ============================================================================

BEGIN;

-- 1) أعمدة جديدة على articles.
ALTER TABLE public.articles
  ADD COLUMN IF NOT EXISTS image_caption text,
  ADD COLUMN IF NOT EXISTS is_headline boolean NOT NULL DEFAULT false;

-- فهرس بسيط للأخبار الرئيسية — بيُسرّع استعلام "الرئيسية" (is_headline = true).
CREATE INDEX IF NOT EXISTS articles_headline_idx
  ON public.articles(is_headline, published_at DESC)
  WHERE is_headline = true AND status = 'published';

-- 2) صلاحيات anon على comments و newsletter_subscribers.
GRANT INSERT ON public.comments TO anon;
GRANT INSERT ON public.newsletter_subscribers TO anon;

-- امسح الـ schema cache في PostgREST عشان الأعمدة الجديدة والصلاحيات تنعكس فوراً.
NOTIFY pgrst, 'reload schema';

COMMIT;
