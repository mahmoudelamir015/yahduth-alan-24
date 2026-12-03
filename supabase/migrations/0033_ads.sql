-- إدارة الإعلانات (Ad Manager) — migration 0033.
--
-- جدول ads: إعلانات مباشرة (صورة/فيديو) أو مواضع إعلانات جوجل، بمكان محدد
-- وجدولة (بداية/نهاية) وحالة تشغيل، مع عدّادات مشاهدة/نقر.
--
-- التتبّع (views/clicks) مش بيقبل أرقام من المتصفح: العميل بيبعت معرّف الإعلان
-- ونوع الحدث بس، والسيرفر بيحسب بصمة الزائر (IP + User-Agent + سر) ويستدعي
-- الدالة record_ad_event. الدالة بتسجّل الحدث مرة واحدة لكل زائر في نافذة
-- زمنية، والعدّاد بيزيد بس لما يتسجّل حدث جديد — فمفيش تضخيم للأرقام.

-- ===================== 1) جدول الإعلانات =====================
create table if not exists public.ads (
  id uuid primary key default gen_random_uuid(),
  title text,
  type text not null default 'image' check (type in ('image', 'video', 'adsense')),
  media_url text,
  target_url text,
  placement text not null check (placement in ('header', 'in_article', 'sidebar', 'footer')),
  start_date timestamptz,
  end_date timestamptz,
  is_active boolean not null default true,
  views integer not null default 0,
  clicks integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists ads_placement_active_idx
  on public.ads (placement, is_active, start_date, end_date);

-- ===================== 2) إعدادات جوجل أدسنس =====================
alter table public.site_settings
  add column if not exists adsense_publisher_id text;

alter table public.site_settings
  add column if not exists adsense_enabled boolean not null default false;

-- ===================== 3) أحداث التتبّع (لمنع التكرار) =====================
create table if not exists public.ad_events (
  id bigserial primary key,
  ad_id uuid not null references public.ads(id) on delete cascade,
  kind text not null check (kind in ('view', 'click')),
  visitor_hash text not null,
  bucket timestamptz not null,
  created_at timestamptz not null default now(),
  unique (ad_id, kind, visitor_hash, bucket)
);

create index if not exists ad_events_created_idx on public.ad_events (created_at desc);

-- ===================== 4) RLS =====================
alter table public.ads enable row level security;
alter table public.ad_events enable row level security;

-- الموقع العام (anon) يقرأ الإعلانات الشغّالة وفي وقتها بس.
drop policy if exists ads_public_read on public.ads;
create policy ads_public_read on public.ads
  for select to anon, authenticated
  using (
    is_active
    and (start_date is null or start_date <= now())
    and (end_date is null or end_date >= now())
  );

-- ad_events مالوش أي policy: محدش يقرأ/يكتب فيه غير service role (اللوحة).

-- ===================== 5) دالة تسجيل الحدث =====================
create or replace function public.record_ad_event(
  p_ad_id uuid,
  p_kind text,
  p_visitor text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  bucket_start timestamptz;
  ad_ok boolean;
  bucket_events integer;
begin
  if p_kind not in ('view', 'click') then
    return false;
  end if;
  if p_visitor is null or length(p_visitor) < 8 then
    return false;
  end if;

  -- الإعلان لازم يكون شغّال وفي مدته، وإلا الحدث مش بيتسجل أصلاً.
  select true into ad_ok
  from public.ads a
  where a.id = p_ad_id
    and a.is_active
    and (a.start_date is null or a.start_date <= now())
    and (a.end_date is null or a.end_date >= now());

  if ad_ok is not true then
    return false;
  end if;

  -- نافذة المشاهدة 6 ساعات، والنقرة ساعة: زائر واحد ميزيدش أكتر من مرة.
  bucket_start := case
    when p_kind = 'view'
      then to_timestamp(floor(extract(epoch from now()) / 21600) * 21600)
    else to_timestamp(floor(extract(epoch from now()) / 3600) * 3600)
  end;

  -- سقف أمان: لو إعلان واحد سجّل أحداث كتير في النافذة، بنوقف (حماية من البوتات).
  select count(*) into bucket_events
  from public.ad_events
  where ad_id = p_ad_id and bucket = bucket_start;

  if bucket_events >= 2000 then
    return false;
  end if;

  insert into public.ad_events (ad_id, kind, visitor_hash, bucket)
  values (p_ad_id, p_kind, p_visitor, bucket_start)
  on conflict (ad_id, kind, visitor_hash, bucket) do nothing;

  if not found then
    return false;
  end if;

  if p_kind = 'view' then
    update public.ads set views = views + 1 where id = p_ad_id;
  else
    update public.ads set clicks = clicks + 1 where id = p_ad_id;
  end if;

  return true;
end;
$$;

revoke all on function public.record_ad_event(uuid, text, text) from public;
grant execute on function public.record_ad_event(uuid, text, text) to anon, authenticated;

-- ===================== 6) صلاحية ads.manage =====================
insert into public.permissions (slug, description)
values ('ads.manage', 'إدارة الإعلانات')
on conflict (slug) do update set description = excluded.description;

insert into public.role_permissions (role_id, permission_id)
select role.id, permission.id
from public.roles role
cross join public.permissions permission
where role.slug = 'super_admin'
  and permission.slug = 'ads.manage'
on conflict do nothing;

notify pgrst, 'reload schema';
