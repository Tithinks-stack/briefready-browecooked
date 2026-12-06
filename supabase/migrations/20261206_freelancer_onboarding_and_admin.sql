-- ============================================================================
-- BriefReady Migration: Freelancer Onboarding, Profile Management & Admin Portal
-- Date: 2026-12-06
-- Reuses existing `public.profiles` table & Supabase Auth without duplicating auth.
-- ============================================================================

-- 1. Extend public.profiles role constraint to support 'admin' securely
ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_role_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_role_check CHECK (role IN ('client', 'freelancer', 'admin'));

-- Ensure non-privileged users can never self-assign 'admin' via direct DB writes
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()::text
      AND role = 'admin'
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, anon, service_role;

CREATE OR REPLACE FUNCTION public.prevent_self_role_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Allow server/service_role and SQL migrations
  IF current_setting('role', true) = 'service_role' OR auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.role = 'admin' THEN
      RAISE EXCEPTION 'Cannot self-assign admin role';
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF NEW.role IS DISTINCT FROM OLD.role AND NOT public.is_admin() THEN
      RAISE EXCEPTION 'Only administrators may change user roles';
    END IF;
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_self_role_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_self_role_escalation
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_self_role_escalation();

-- Replace broad profiles policies with explicit read/insert/update rules
DROP POLICY IF EXISTS "profiles_read_own_or_demo" ON public.profiles;
DROP POLICY IF EXISTS "profiles_upsert_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_policy" ON public.profiles;
DROP POLICY IF EXISTS "profiles_insert_own_non_admin" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_own_or_admin" ON public.profiles;

CREATE POLICY "profiles_select_policy" ON public.profiles
  FOR SELECT USING (
    auth.uid()::text = id
    OR public.is_admin()
    OR is_demo = TRUE
  );

CREATE POLICY "profiles_insert_own_non_admin" ON public.profiles
  FOR INSERT WITH CHECK (
    auth.uid()::text = id
    AND role IN ('client', 'freelancer')
  );

CREATE POLICY "profiles_update_own_or_admin" ON public.profiles
  FOR UPDATE USING (
    auth.uid()::text = id
    OR public.is_admin()
  )
  WITH CHECK (
    public.is_admin()
    OR (
      auth.uid()::text = id
      AND role IN ('client', 'freelancer')
    )
  );

-- ============================================================================
-- 2. Freelancer Profiles Table (extends public.profiles)
-- ============================================================================
console.log("Logged-in user ID:", user.id);
CREATE TABLE IF NOT EXISTS public.freelancer_profiles (
  user_id TEXT PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  professional_headline TEXT NOT NULL DEFAULT '',
  avatar_url TEXT,
  avatar_path TEXT,
  contact_email TEXT NOT NULL,
  short_bio TEXT NOT NULL DEFAULT '',
  years_of_experience INTEGER NOT NULL DEFAULT 0 CHECK (years_of_experience >= 0 AND years_of_experience <= 60),
  current_role_title TEXT,
  skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  skill_categories JSONB NOT NULL DEFAULT '[]'::jsonb,
  resume_url TEXT,
  resume_path TEXT,
  resume_filename TEXT,
  github_url TEXT,
  portfolio_url TEXT,
  linkedin_url TEXT,
  other_links JSONB NOT NULL DEFAULT '[]'::jsonb,
  pricing_type TEXT NOT NULL DEFAULT 'Hourly' CHECK (pricing_type IN ('Hourly', 'Fixed Project')),
  starting_rate NUMERIC(12, 2) CHECK (starting_rate IS NULL OR starting_rate >= 0),
  currency TEXT NOT NULL DEFAULT 'USD',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'pending_review', 'approved', 'rejected', 'suspended')),
  rejection_reason TEXT,
  suspension_reason TEXT,
  admin_notes TEXT,
  profile_completion INTEGER NOT NULL DEFAULT 0 CHECK (profile_completion >= 0 AND profile_completion <= 100),
  submitted_at TIMESTAMPTZ,
  reviewed_at TIMESTAMPTZ,
  reviewed_by TEXT REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_freelancer_profiles_status
  ON public.freelancer_profiles(status);

CREATE INDEX IF NOT EXISTS idx_freelancer_profiles_experience
  ON public.freelancer_profiles(years_of_experience);

CREATE INDEX IF NOT EXISTS idx_freelancer_profiles_skills_gin
  ON public.freelancer_profiles USING GIN (skills);

-- Enforce that non-admin users cannot self-approve or bypass suspension
CREATE OR REPLACE FUNCTION public.enforce_freelancer_profile_governance()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := NOW();

  IF current_setting('role', true) = 'service_role' OR auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  IF public.is_admin() THEN
    RETURN NEW;
  END IF;

  -- Non-admin user checks
  IF TG_OP = 'INSERT' THEN
    IF NEW.status NOT IN ('draft', 'pending_review') THEN
      RAISE EXCEPTION 'Freelancers can only create profiles as draft or pending_review';
    END IF;
    NEW.rejection_reason := NULL;
    NEW.suspension_reason := NULL;
    NEW.reviewed_at := NULL;
    NEW.reviewed_by := NULL;
    NEW.admin_notes := NULL;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF OLD.status = 'suspended' THEN
      RAISE EXCEPTION 'Suspended profiles can only be modified by an administrator';
    END IF;

    IF NEW.status NOT IN ('draft', 'pending_review') THEN
      RAISE EXCEPTION 'Only administrators may set profile status to %', NEW.status;
    END IF;

    -- Prevent non-admins from tampering with review audit columns
    NEW.rejection_reason := OLD.rejection_reason;
    NEW.suspension_reason := OLD.suspension_reason;
    NEW.reviewed_at := OLD.reviewed_at;
    NEW.reviewed_by := OLD.reviewed_by;
    NEW.admin_notes := OLD.admin_notes;
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_freelancer_profile_governance ON public.freelancer_profiles;
CREATE TRIGGER trg_freelancer_profile_governance
  BEFORE INSERT OR UPDATE ON public.freelancer_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_freelancer_profile_governance();

ALTER TABLE public.freelancer_profiles ENABLE ROW LEVEL SECURITY;

GRANT ALL ON TABLE public.freelancer_profiles TO service_role;
GRANT SELECT, INSERT, UPDATE ON TABLE public.freelancer_profiles TO authenticated;

DROP POLICY IF EXISTS "freelancer_profiles_select" ON public.freelancer_profiles;
CREATE POLICY "freelancer_profiles_select" ON public.freelancer_profiles
  FOR SELECT USING (
    auth.uid()::text = user_id
    OR public.is_admin()
    OR (status = 'approved' AND auth.role() = 'authenticated')
  );

DROP POLICY IF EXISTS "freelancer_profiles_insert_own" ON public.freelancer_profiles;
CREATE POLICY "freelancer_profiles_insert_own" ON public.freelancer_profiles
  FOR INSERT WITH CHECK (
    auth.uid()::text = user_id
    AND status IN ('draft', 'pending_review')
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()::text AND p.role = 'freelancer'
    )
  );

DROP POLICY IF EXISTS "freelancer_profiles_update_own_or_admin" ON public.freelancer_profiles;
CREATE POLICY "freelancer_profiles_update_own_or_admin" ON public.freelancer_profiles
  FOR UPDATE USING (
    auth.uid()::text = user_id
    OR public.is_admin()
  )
  WITH CHECK (
    public.is_admin()
    OR (
      auth.uid()::text = user_id
      AND status IN ('draft', 'pending_review')
    )
  );

-- ============================================================================
-- 3. Freelancer Project Experience Table (dynamic portfolio projects)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.freelancer_projects (
  id TEXT PRIMARY KEY,
  freelancer_user_id TEXT NOT NULL REFERENCES public.freelancer_profiles(user_id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  technologies JSONB NOT NULL DEFAULT '[]'::jsonb,
  role TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT '',
  client_or_organization TEXT,
  live_url TEXT,
  repository_url TEXT,
  screenshots JSONB NOT NULL DEFAULT '[]'::jsonb,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_freelancer_projects_owner
  ON public.freelancer_projects(freelancer_user_id, display_order);

ALTER TABLE public.freelancer_projects ENABLE ROW LEVEL SECURITY;

GRANT ALL ON TABLE public.freelancer_projects TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.freelancer_projects TO authenticated;

DROP POLICY IF EXISTS "freelancer_projects_select" ON public.freelancer_projects;
CREATE POLICY "freelancer_projects_select" ON public.freelancer_projects
  FOR SELECT USING (
    auth.uid()::text = freelancer_user_id
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.freelancer_profiles fp
      WHERE fp.user_id = freelancer_projects.freelancer_user_id
        AND fp.status = 'approved'
        AND auth.role() = 'authenticated'
    )
  );

DROP POLICY IF EXISTS "freelancer_projects_mutate_own_or_admin" ON public.freelancer_projects;
CREATE POLICY "freelancer_projects_mutate_own_or_admin" ON public.freelancer_projects
  FOR ALL USING (
    public.is_admin()
    OR (
      auth.uid()::text = freelancer_user_id
      AND EXISTS (
        SELECT 1 FROM public.freelancer_profiles fp
        WHERE fp.user_id = freelancer_user_id AND fp.status <> 'suspended'
      )
    )
  )
  WITH CHECK (
    public.is_admin()
    OR (
      auth.uid()::text = freelancer_user_id
      AND EXISTS (
        SELECT 1 FROM public.freelancer_profiles fp
        WHERE fp.user_id = freelancer_user_id AND fp.status <> 'suspended'
      )
    )
  );

-- ============================================================================
-- 4. Admin Audit Log Table
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.freelancer_admin_audit_logs (
  id TEXT PRIMARY KEY,
  freelancer_user_id TEXT NOT NULL REFERENCES public.freelancer_profiles(user_id) ON DELETE CASCADE,
  admin_user_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK (action IN ('approved', 'rejected', 'suspended', 'reactivated', 'edited')),
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.freelancer_admin_audit_logs ENABLE ROW LEVEL SECURITY;
GRANT ALL ON TABLE public.freelancer_admin_audit_logs TO service_role;
GRANT SELECT, INSERT ON TABLE public.freelancer_admin_audit_logs TO authenticated;

DROP POLICY IF EXISTS "admin_audit_logs_admin_only" ON public.freelancer_admin_audit_logs;
CREATE POLICY "admin_audit_logs_admin_only" ON public.freelancer_admin_audit_logs
  FOR ALL USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================================
-- 5. Supabase Storage Buckets & Policies
--    - freelancer-resumes (private PDF resumes, 10MB limit)
--    - freelancer-media (profile photos & project screenshots, 5MB limit)
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'freelancer-resumes',
    'freelancer-resumes',
    FALSE,
    10485760,
    ARRAY['application/pdf']::text[]
  ),
  (
    'freelancer-media',
    'freelancer-media',
    TRUE,
    5242880,
    ARRAY['image/png', 'image/jpeg', 'image/webp']::text[]
  )
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Private resume storage policies: owner folder (<uid>/...) or admin only
DROP POLICY IF EXISTS "resumes_select_owner_or_admin" ON storage.objects;
CREATE POLICY "resumes_select_owner_or_admin" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'freelancer-resumes'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
    )
  );

DROP POLICY IF EXISTS "resumes_insert_owner_or_admin" ON storage.objects;
CREATE POLICY "resumes_insert_owner_or_admin" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'freelancer-resumes'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
    )
  );

DROP POLICY IF EXISTS "resumes_update_owner_or_admin" ON storage.objects;
CREATE POLICY "resumes_update_owner_or_admin" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'freelancer-resumes'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
    )
  );

DROP POLICY IF EXISTS "resumes_delete_owner_or_admin" ON storage.objects;
CREATE POLICY "resumes_delete_owner_or_admin" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'freelancer-resumes'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
    )
  );

-- Media (profile photos & project screenshots) policies
DROP POLICY IF EXISTS "freelancer_media_public_read" ON storage.objects;
CREATE POLICY "freelancer_media_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'freelancer-media');

DROP POLICY IF EXISTS "freelancer_media_insert_owner_or_admin" ON storage.objects;
CREATE POLICY "freelancer_media_insert_owner_or_admin" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'freelancer-media'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
    )
  );

DROP POLICY IF EXISTS "freelancer_media_update_owner_or_admin" ON storage.objects;
CREATE POLICY "freelancer_media_update_owner_or_admin" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'freelancer-media'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
    )
  );

DROP POLICY IF EXISTS "freelancer_media_delete_owner_or_admin" ON storage.objects;
CREATE POLICY "freelancer_media_delete_owner_or_admin" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'freelancer-media'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
    )
  );
