-- Allow the authenticated admin API to call the category soft-delete RPC
-- through its service-role client while still validating the acting staff user.

CREATE OR REPLACE FUNCTION public.soft_delete_category(
  p_category_id uuid,
  p_actor_id uuid DEFAULT NULL
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_count integer := 0;
BEGIN
  IF p_actor_id IS NULL OR NOT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = p_actor_id AND status = 'active'
  ) THEN
    RAISE EXCEPTION 'not_authorized';
  END IF;

  IF auth.role() = 'service_role' THEN
    IF NOT public.has_permission(p_actor_id, 'categories.manage')
      AND NOT public.has_permission(p_actor_id, 'categories.delete')
      AND NOT EXISTS (
        SELECT 1
        FROM public.profiles profile
        JOIN public.roles role ON role.id = profile.role_id
        WHERE profile.id = p_actor_id
          AND profile.status = 'active'
          AND role.slug = 'super_admin'
      ) THEN
      RAISE EXCEPTION 'not_authorized';
    END IF;
  ELSIF p_actor_id IS DISTINCT FROM auth.uid()
    OR NOT public.has_permission(auth.uid(), 'categories.manage') THEN
    RAISE EXCEPTION 'not_authorized';
  END IF;

  UPDATE public.articles
  SET status = 'archived',
      archive_reason = 'category_deleted',
      trashed_by = NULL,
      trashed_at = NULL,
      is_breaking = false,
      breaking_expires_at = NULL,
      updated_at = now()
  WHERE category_id = p_category_id
    AND status <> 'trash';

  GET DIAGNOSTICS v_count = ROW_COUNT;

  UPDATE public.categories
  SET is_active = false,
      deleted_at = now(),
      updated_at = now()
  WHERE id = p_category_id
    AND deleted_at IS NULL;

  RETURN v_count;
END;
$function$;

REVOKE ALL ON FUNCTION public.soft_delete_category(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.soft_delete_category(uuid, uuid) TO authenticated, service_role;

NOTIFY pgrst, 'reload schema';