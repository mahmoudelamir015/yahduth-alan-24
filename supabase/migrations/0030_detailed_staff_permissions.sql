INSERT INTO public.permissions (slug, description) VALUES
  ('articles.schedule', 'جدولة المقالات'),
  ('articles.archive', 'أرشفة المقالات'),
  ('articles.feature', 'تعيين الأخبار العاجلة والمانشيت'),
  ('categories.create', 'إنشاء الأقسام'),
  ('categories.edit', 'تعديل الأقسام'),
  ('categories.delete', 'حذف الأقسام'),
  ('pages.publish', 'إظهار وإخفاء الصفحات'),
  ('settings.site', 'تعديل إعدادات الموقع العامة'),
  ('settings.appearance', 'تعديل المظهر والألوان'),
  ('settings.maintenance', 'إدارة وضع الصيانة')
ON CONFLICT (slug) DO UPDATE
SET description = EXCLUDED.description;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT role.id, permission.id
FROM public.roles role
CROSS JOIN public.permissions permission
WHERE role.slug = 'super_admin'
  AND permission.slug IN (
    'articles.schedule', 'articles.archive', 'articles.feature',
    'categories.create', 'categories.edit', 'categories.delete', 'pages.publish',
    'settings.site', 'settings.appearance', 'settings.maintenance'
  )
ON CONFLICT DO NOTHING;

NOTIFY pgrst, 'reload schema';