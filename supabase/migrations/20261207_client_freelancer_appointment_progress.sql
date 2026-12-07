-- ============================================================================
-- BriefReady Migration: Client-Freelancer Discovery, Appointment & Progress
-- Date: 2026-12-07
-- Purpose:
--   1. Allow authenticated clients to view all registered freelancers
--      (profiles with role = 'freelancer', freelancer_profiles not suspended/rejected,
--      and their portfolio freelancer_projects).
--   2. Ensure workspace_notifications & workspace_activity are enabled in Realtime.
-- ============================================================================

-- 1. Profiles: authenticated clients can read all real registered freelancers
DROP POLICY IF EXISTS "profiles_select_policy" ON public.profiles;
CREATE POLICY "profiles_select_policy" ON public.profiles
  FOR SELECT USING (
    auth.uid()::text = id
    OR public.is_admin()
    OR (
      role = 'freelancer'
      AND is_demo = FALSE
      AND auth.role() = 'authenticated'
    )
    OR EXISTS (
      SELECT 1 FROM public.projects p
      WHERE (p.client_id = auth.uid()::text AND p.lead_freelancer_id = profiles.id)
         OR (p.lead_freelancer_id = auth.uid()::text AND p.client_id = profiles.id)
    )
  );

-- 2. Freelancer profiles: authenticated users can read registered/pending/approved freelancers
DROP POLICY IF EXISTS "freelancer_profiles_select" ON public.freelancer_profiles;
CREATE POLICY "freelancer_profiles_select" ON public.freelancer_profiles
  FOR SELECT USING (
    auth.uid()::text = user_id
    OR public.is_admin()
    OR (
      status IN ('draft', 'pending_review', 'approved')
      AND auth.role() = 'authenticated'
    )
  );

-- 3. Freelancer portfolio projects: authenticated users can inspect non-suspended/non-rejected portfolios
DROP POLICY IF EXISTS "freelancer_projects_select" ON public.freelancer_projects;
CREATE POLICY "freelancer_projects_select" ON public.freelancer_projects
  FOR SELECT USING (
    auth.uid()::text = freelancer_user_id
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.freelancer_profiles fp
      WHERE fp.user_id = freelancer_projects.freelancer_user_id
        AND fp.status IN ('draft', 'pending_review', 'approved')
        AND auth.role() = 'authenticated'
    )
  );

-- 4. Enable Realtime on workspace_notifications and workspace_activity (idempotent)
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['workspace_notifications', 'workspace_activity', 'workspace_conversations', 'workspace_messages']
  LOOP
    IF NOT EXISTS (
      SELECT 1
      FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = tbl
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
    END IF;
  END LOOP;
END $$;
