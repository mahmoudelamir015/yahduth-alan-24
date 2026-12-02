-- رقم موبايل الموظفين — أساس الدخول بالرقم + كلمة المرور (بدل البريد).
--
-- الرقم بيتخزن بصيغة دولية E.164 (+201012345678) في مكانين:
--   • auth.users.phone  ← Supabase Auth بيستخدمه في signInWithPassword({ phone })
--   • public.profiles.phone ← للعرض والبحث في لوحة التحكم
-- الكود بيكتب في الاتنين مع بعض (src/lib/staff-phone.ts) بعد التحقق من الصيغة.
--
-- unique على profiles.phone: يمنع تكرار الرقم بين موظفين. الصفوف الفاضية
-- (null) مسموحة ومش بتتعارض، فالموظف القديم يقدر يفضل من غير رقم.

alter table public.profiles
  add column if not exists phone text;

create unique index if not exists profiles_phone_unique
  on public.profiles (phone)
  where phone is not null;
