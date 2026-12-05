-- 0034 — إعدادات شريط «نبض اليوم»
--
-- الشريط بيتقرأ من عمود واحد في نفس جدول إعدادات الموقع (site_settings).
-- تعديل الخلية دي من Supabase (Table editor → site_settings → nabd) بيفعّل
-- أو يوقف الشريط أو أي قسم فيه فوراً، من غير أي نشر جديد للموقع.
--
-- الشكل:
--   { "enabled": true, "prayers": true, "cityPicker": true, "install": true, "defaultCity": "cairo" }
--
-- الكود fail-open: لو العمود مش موجود، الشريط بيشتغل بالإعدادات الافتراضية
-- دي بالظبط، فالموقع مش بيتأثر قبل تشغيل الـ migration.

alter table public.site_settings
  add column if not exists nabd jsonb not null
  default '{"enabled": true, "prayers": true, "occasions": true, "cityPicker": true, "defaultCity": "cairo"}'::jsonb;

comment on column public.site_settings.nabd is
  'إعدادات شريط نبض اليوم: enabled (الشريط كله)، prayers (المواقيت)، cityPicker (تغيير المدينة)، install (بطاقة تثبيت التطبيق على أندرويد)، defaultCity (مدينة الزائر الافتراضية).';
