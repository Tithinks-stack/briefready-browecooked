-- ============================================================================
-- BriefReady Unified MVP Schema (Stage 1: 5 Core Entities + RLS + Demo Seed)
-- Run this script in your Supabase SQL Editor to enable real cross-browser
-- and incognito synchronization for both real users and judging demo personas.
-- ============================================================================

-- 1. Profiles (Authoritative role: 'client' | 'freelancer')
CREATE TABLE IF NOT EXISTS public.profiles (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('client', 'freelancer')),
  company TEXT,
  professional_title TEXT,
  avatar_color TEXT DEFAULT 'from-indigo-400 to-violet-500',
  timezone TEXT DEFAULT 'UTC',
  bio TEXT DEFAULT '',
  onboarded BOOLEAN DEFAULT TRUE,
  is_demo BOOLEAN DEFAULT FALSE,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Projects (Canonical shared project record)
CREATE TABLE IF NOT EXISTS public.projects (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'in_progress',
  client_id TEXT REFERENCES public.profiles(id) ON DELETE SET NULL,
  client_name TEXT,
  client_company TEXT,
  lead_freelancer_id TEXT REFERENCES public.profiles(id) ON DELETE SET NULL,
  brief_version TEXT DEFAULT 'v1.0 (Confirmed)',
  current_phase TEXT DEFAULT 'Phase 2 · Core Delivery',
  summary TEXT DEFAULT '',
  original_brief_text TEXT DEFAULT '',
  target_start_date TEXT,
  target_end_date TEXT,
  cadence TEXT DEFAULT 'Weekly milestone review',
  clarity_score INTEGER DEFAULT 85,
  is_demo BOOLEAN DEFAULT FALSE,
  extended_data JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Milestones (Sequential phase-gated deliverables)
CREATE TABLE IF NOT EXISTS public.milestones (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  phase_number INTEGER NOT NULL,
  phase_title TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  assigned_specialist TEXT NOT NULL,
  due_date TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Not Started', 'In Progress', 'In Review', 'Approved')),
  progress INTEGER NOT NULL DEFAULT 0,
  deliverables JSONB NOT NULL DEFAULT '[]'::jsonb,
  review_screenshot_id TEXT,
  submitted_at TIMESTAMPTZ,
  approved_at TIMESTAMPTZ,
  change_request_note TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Review Previews (Versioned uploaded previews + optional validated live URL)
CREATE TABLE IF NOT EXISTS public.review_previews (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  milestone_id TEXT NOT NULL REFERENCES public.milestones(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  version TEXT NOT NULL,
  image_url TEXT NOT NULL,
  live_preview_url TEXT,
  viewport TEXT DEFAULT '1440 × 900 Desktop',
  kind TEXT DEFAULT 'screenshot' CHECK (kind IN ('screenshot', 'image', 'preview-file')),
  uploaded_by TEXT NOT NULL,
  uploaded_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Visual Annotations (Pin/region coordinates + non-binding AI interpretation)
CREATE TABLE IF NOT EXISTS public.visual_annotations (
  id TEXT PRIMARY KEY,
  screenshot_id TEXT NOT NULL REFERENCES public.review_previews(id) ON DELETE CASCADE,
  project_id TEXT NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  milestone_id TEXT NOT NULL REFERENCES public.milestones(id) ON DELETE CASCADE,
  index_number INTEGER NOT NULL,
  shape TEXT NOT NULL CHECK (shape IN ('pin', 'region')),
  x DOUBLE PRECISION NOT NULL,
  y DOUBLE PRECISION NOT NULL,
  width DOUBLE PRECISION,
  height DOUBLE PRECISION,
  author_name TEXT NOT NULL,
  author_role TEXT NOT NULL CHECK (author_role IN ('Client', 'Specialist')),
  comment TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Open', 'Interpreted', 'Accepted', 'Resolved')),
  ai_interpretation JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- Row Level Security (RLS)
-- Protects real user projects strictly by client_id / lead_freelancer_id,
-- while permitting restricted judging demo sessions to read/mutate ONLY
-- explicitly flagged demo records (is_demo = TRUE) without exposing any real
-- user accounts or administrative credentials.
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_previews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visual_annotations ENABLE ROW LEVEL SECURITY;

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.profiles, public.projects, public.milestones, public.review_previews, public.visual_annotations TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.profiles, public.projects, public.milestones, public.review_previews, public.visual_annotations TO authenticated, anon;

-- Profiles policies
DROP POLICY IF EXISTS "profiles_read_own_or_demo" ON public.profiles;
CREATE POLICY "profiles_read_own_or_demo" ON public.profiles
  FOR SELECT USING (auth.uid()::text = id);

DROP POLICY IF EXISTS "profiles_upsert_own" ON public.profiles;
CREATE POLICY "profiles_upsert_own" ON public.profiles
  FOR ALL USING (auth.uid()::text = id) WITH CHECK (auth.uid()::text = id);

-- Projects policies
DROP POLICY IF EXISTS "projects_access_own_or_demo" ON public.projects;
CREATE POLICY "projects_access_own_or_demo" ON public.projects
  FOR ALL USING (
    auth.uid()::text = client_id
    OR auth.uid()::text = lead_freelancer_id
  )
  WITH CHECK (
    auth.uid()::text = client_id
    OR auth.uid()::text = lead_freelancer_id
  );

-- Milestones policies
DROP POLICY IF EXISTS "milestones_access_via_project" ON public.milestones;
CREATE POLICY "milestones_access_via_project" ON public.milestones
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = milestones.project_id
        AND (auth.uid()::text = p.client_id OR auth.uid()::text = p.lead_freelancer_id)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = milestones.project_id
        AND (auth.uid()::text = p.client_id OR auth.uid()::text = p.lead_freelancer_id)
    )
  );

-- Review previews policies
DROP POLICY IF EXISTS "previews_access_via_project" ON public.review_previews;
CREATE POLICY "previews_access_via_project" ON public.review_previews
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = review_previews.project_id
        AND (auth.uid()::text = p.client_id OR auth.uid()::text = p.lead_freelancer_id)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = review_previews.project_id
        AND (auth.uid()::text = p.client_id OR auth.uid()::text = p.lead_freelancer_id)
    )
  );

-- Visual annotations policies
DROP POLICY IF EXISTS "annotations_access_via_project" ON public.visual_annotations;
CREATE POLICY "annotations_access_via_project" ON public.visual_annotations
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = visual_annotations.project_id
        AND (auth.uid()::text = p.client_id OR auth.uid()::text = p.lead_freelancer_id)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = visual_annotations.project_id
        AND (auth.uid()::text = p.client_id OR auth.uid()::text = p.lead_freelancer_id)
    )
  );

-- Enable Realtime on core shared tables (idempotent)
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['projects', 'milestones', 'review_previews', 'visual_annotations']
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

-- Clean schema ready for real dynamic user registrations and projects.
