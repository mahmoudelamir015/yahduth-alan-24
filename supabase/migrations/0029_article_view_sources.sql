ALTER TABLE public.article_views
  ADD COLUMN IF NOT EXISTS referrer_host text;

DROP FUNCTION IF EXISTS public.record_article_view(uuid, text);

CREATE OR REPLACE FUNCTION public.record_article_view(
  p_article_id uuid,
  p_ip_hash text DEFAULT NULL,
  p_referrer_host text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
BEGIN
  INSERT INTO public.article_views (article_id, ip_hash, referrer_host)
  SELECT p_article_id, p_ip_hash, NULLIF(left(lower(btrim(p_referrer_host)), 255), '')
  WHERE EXISTS (
    SELECT 1 FROM public.articles
    WHERE id = p_article_id AND status = 'published' AND published_at <= now()
  );

  UPDATE public.articles
  SET view_count = view_count + 1
  WHERE id = p_article_id AND status = 'published' AND published_at <= now();
END;
$function$;

REVOKE ALL ON FUNCTION public.record_article_view(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_article_view(uuid, text, text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.dashboard_analytics()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
  WITH cairo_today AS (
    SELECT (now() AT TIME ZONE 'Africa/Cairo')::date AS value
  ), days AS (
    SELECT generate_series(value - 6, value, interval '1 day')::date AS day
    FROM cairo_today
  ), daily_views AS (
    SELECT (v.created_at AT TIME ZONE 'Africa/Cairo')::date AS day, count(*)::int AS views
    FROM public.article_views v, cairo_today
    WHERE v.created_at >= (date_trunc('day', cairo_today.value::timestamp) AT TIME ZONE 'Africa/Cairo') - interval '6 days'
    GROUP BY 1
  ), category_counts AS (
    SELECT c.name, count(a.id)::int AS value
    FROM public.categories c
    LEFT JOIN public.articles a ON a.category_id = c.id
    GROUP BY c.id, c.name, c.sort_order
    ORDER BY c.sort_order, c.name
  ), article_view_counts AS (
    SELECT a.id, a.title, a.slug, count(v.id)::int AS views
    FROM public.articles a
    LEFT JOIN public.article_views v ON v.article_id = a.id
    GROUP BY a.id, a.title, a.slug, a.published_at
    ORDER BY count(v.id) DESC, a.published_at DESC NULLS LAST
    LIMIT 12
  ), traffic_sources AS (
    SELECT COALESCE(NULLIF(v.referrer_host, ''), 'مباشر') AS source, count(*)::int AS views
    FROM public.article_views v
    GROUP BY 1
    ORDER BY count(*) DESC
    LIMIT 10
  )
  SELECT jsonb_build_object(
    'articles_total', (SELECT count(*)::int FROM public.articles),
    'articles_published', (SELECT count(*)::int FROM public.articles WHERE status = 'published'),
    'views_total', (SELECT count(*)::int FROM public.article_views),
    'views_today', (SELECT count(*)::int FROM public.article_views, cairo_today WHERE created_at >= date_trunc('day', cairo_today.value::timestamp) AT TIME ZONE 'Africa/Cairo'),
    'daily_views', COALESCE((SELECT jsonb_agg(jsonb_build_object('date', to_char(days.day, 'DD Mon'), 'views', COALESCE(daily_views.views, 0)) ORDER BY days.day) FROM days LEFT JOIN daily_views USING (day)), '[]'::jsonb),
    'category_distribution', COALESCE((SELECT jsonb_agg(jsonb_build_object('name', name, 'value', value)) FROM category_counts), '[]'::jsonb),
    'article_views', COALESCE((SELECT jsonb_agg(jsonb_build_object('id', id, 'title', title, 'slug', slug, 'views', views)) FROM article_view_counts), '[]'::jsonb),
    'traffic_sources', COALESCE((SELECT jsonb_agg(jsonb_build_object('source', source, 'views', views)) FROM traffic_sources), '[]'::jsonb)
  );
$function$;

REVOKE ALL ON FUNCTION public.dashboard_analytics() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.dashboard_analytics() TO service_role;

NOTIFY pgrst, 'reload schema';