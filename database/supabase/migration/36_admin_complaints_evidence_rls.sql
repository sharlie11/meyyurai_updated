-- 36_admin_complaints_evidence_rls.sql
-- Grant verified administrators (public.is_admin, including confirmed @saveetha.com domain users)
-- read/update visibility across complaints, evidence, and user_profiles

CREATE OR REPLACE FUNCTION public.is_admin(user_uuid UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF user_uuid IS NULL THEN
    RETURN FALSE;
  END IF;
  RETURN EXISTS (
    SELECT 1 FROM public.admin_users WHERE id = user_uuid AND role = 'admin'
  ) OR EXISTS (
    SELECT 1 FROM auth.users
    WHERE id = user_uuid
      AND email_confirmed_at IS NOT NULL
      AND lower(email) LIKE '%@saveetha.com'
  );
END;
$$;

DROP POLICY IF EXISTS "Admins can view all complaints" ON public.complaints;
CREATE POLICY "Admins can view all complaints"
  ON public.complaints FOR SELECT
  USING (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins can update complaint status" ON public.complaints;
CREATE POLICY "Admins can update complaint status"
  ON public.complaints FOR UPDATE
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins can view all evidence" ON public.evidence;
CREATE POLICY "Admins can view all evidence"
  ON public.evidence FOR SELECT
  USING (public.is_admin(auth.uid()));

DO $$
BEGIN
  IF to_regclass('public.user_profiles') IS NOT NULL THEN
    EXECUTE 'DROP POLICY IF EXISTS "Admins can view all user_profiles" ON public.user_profiles';
    EXECUTE 'CREATE POLICY "Admins can view all user_profiles" ON public.user_profiles FOR SELECT USING (public.is_admin(auth.uid()))';
  END IF;
END $$;

-- Example: Grant admin access to an existing registered user:
-- INSERT INTO public.admin_users (id, role)
-- SELECT id, ''admin'' FROM auth.users WHERE email = ''admin@example.com''
-- ON CONFLICT (id) DO UPDATE SET role = ''admin'';
