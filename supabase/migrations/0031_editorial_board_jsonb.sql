-- هيئة التحرير: من جدول editorial_board (migration 0014) إلى site_settings.editorial_board (JSONB).
-- السبب: المحتوى صغير وبيتغيّر نادراً، والحفظ في صف واحد بيخلي التعديل atomic
-- من لوحة التحكم بدون migration لكل تغيير.
--
-- الترتيب في المصفوفة هو ترتيب الظهور في شريط الموقع.
-- كل عنصر: {"id": "...", "name": "...", "position": "...", "bio": "..."}

alter table public.site_settings
  add column if not exists editorial_board jsonb not null default '[]'::jsonb;

-- نقل الأعضاء النشطين من الجدول القديم مرة واحدة لو العمود الجديد فاضي.
update public.site_settings as s
set editorial_board = coalesce((
  select jsonb_agg(
           jsonb_build_object(
             'id', b.id,
             'name', b.name,
             'position', b.position,
             'bio', coalesce(b.bio, '')
           )
           order by b.display_order, b.created_at
         )
  from public.editorial_board as b
  where b.is_active = true
), '[]'::jsonb)
where s.id = true
  and (s.editorial_board is null or s.editorial_board = '[]'::jsonb);
