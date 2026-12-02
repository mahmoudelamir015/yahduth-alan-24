INSERT INTO public.permissions (slug, description)
VALUES ('media.manage', 'إدارة مكتبة الوسائط وتعديل بياناتها وحذف ملفاتها')
ON CONFLICT (slug) DO UPDATE
SET description = EXCLUDED.description;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT role.id, permission.id
FROM public.roles role
JOIN public.permissions permission ON permission.slug = 'media.manage'
WHERE role.slug = 'super_admin'
ON CONFLICT DO NOTHING;

NOTIFY pgrst, 'reload schema';