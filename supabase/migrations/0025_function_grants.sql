-- ============================================================================
-- Migration 0025: صلاحيات GRANT للدوال اللي admin staff بيستخدمها
-- ============================================================================
--
-- المشكلة: لو admin حاول يحذف قسم، الـ RPC soft_delete_category بيرجع
--   "permission denied for function soft_delete_category".
--
-- السبب: الـ function اتعرّفت بـ SECURITY DEFINER (في 0016_archive_categories.sql)
--   لكن مفيش GRANT EXECUTE صريح لـ authenticated. بدون الـ grant، الـ Postgres
--   بيرفض استدعاء الـ function حتى لو الـ policies اسمحت بالعملية.
--
-- الـ SECURITY DEFINER functions بتشتغل بصلاحيات المالك (postgres role) فالـ
-- الـ grant للـ authenticated/service_role بس هو اللي بيسمح لهم ينفذوها.
--
-- الإصلاح: منح EXECUTE صراحةً على الدوال المستخدمة + ضمان صلاحيات
--   SELECT/UPDATE على الجداول اللي الـ functions بتلمسها.
-- ============================================================================

BEGIN;

-- 1) صلاحيات EXECUTE على الدوال المستخدمة من اللوحة.
GRANT EXECUTE ON FUNCTION public.soft_delete_category(uuid, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.restore_category_articles(uuid) TO authenticated, service_role;

-- 2) صلاحيات table-level الـ authenticated للجداول المتأثرة.
--    الـ admin staff بيحتاج SELECT (للمراجعة) + UPDATE (لحالة soft delete).
--    INSERT/DELETE موجودة أصلاً من 0004 (CRUD كامل للـ authenticated).
GRANT SELECT, UPDATE ON public.articles TO authenticated;
GRANT SELECT, UPDATE ON public.categories TO authenticated;

-- 3) مزامنة schema cache.
NOTIFY pgrst, 'reload schema';

COMMIT;
