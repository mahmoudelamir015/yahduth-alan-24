INSERT INTO public.roles (name, slug, description, is_system)
VALUES ('موظف بصلاحيات مخصصة', 'custom_staff', 'صلاحيات المستخدم تُدار من إعداداته الفردية', true)
ON CONFLICT (slug) DO UPDATE
SET name = EXCLUDED.name,
    description = EXCLUDED.description,
    is_system = true;

NOTIFY pgrst, 'reload schema';