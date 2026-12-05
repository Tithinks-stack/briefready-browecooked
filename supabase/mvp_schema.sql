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
  FOR SELECT USING (is_demo = TRUE OR auth.uid()::text = id);

DROP POLICY IF EXISTS "profiles_upsert_own" ON public.profiles;
CREATE POLICY "profiles_upsert_own" ON public.profiles
  FOR ALL USING (auth.uid()::text = id) WITH CHECK (auth.uid()::text = id);

-- Projects policies
DROP POLICY IF EXISTS "projects_access_own_or_demo" ON public.projects;
CREATE POLICY "projects_access_own_or_demo" ON public.projects
  FOR ALL USING (
    is_demo = TRUE
    OR auth.uid()::text = client_id
    OR auth.uid()::text = lead_freelancer_id
  )
  WITH CHECK (
    is_demo = TRUE
    OR auth.uid()::text = client_id
    OR auth.uid()::text = lead_freelancer_id
  );

-- Milestones policies
DROP POLICY IF EXISTS "milestones_access_via_project" ON public.milestones;
CREATE POLICY "milestones_access_via_project" ON public.milestones
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = milestones.project_id
        AND (p.is_demo = TRUE OR auth.uid()::text = p.client_id OR auth.uid()::text = p.lead_freelancer_id)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = milestones.project_id
        AND (p.is_demo = TRUE OR auth.uid()::text = p.client_id OR auth.uid()::text = p.lead_freelancer_id)
    )
  );

-- Review previews policies
DROP POLICY IF EXISTS "previews_access_via_project" ON public.review_previews;
CREATE POLICY "previews_access_via_project" ON public.review_previews
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = review_previews.project_id
        AND (p.is_demo = TRUE OR auth.uid()::text = p.client_id OR auth.uid()::text = p.lead_freelancer_id)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = review_previews.project_id
        AND (p.is_demo = TRUE OR auth.uid()::text = p.client_id OR auth.uid()::text = p.lead_freelancer_id)
    )
  );

-- Visual annotations policies
DROP POLICY IF EXISTS "annotations_access_via_project" ON public.visual_annotations;
CREATE POLICY "annotations_access_via_project" ON public.visual_annotations
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = visual_annotations.project_id
        AND (p.is_demo = TRUE OR auth.uid()::text = p.client_id OR auth.uid()::text = p.lead_freelancer_id)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = visual_annotations.project_id
        AND (p.is_demo = TRUE OR auth.uid()::text = p.client_id OR auth.uid()::text = p.lead_freelancer_id)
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

-- ============================================================================
-- Canonical Judging Demo Seed (Shared Northstar Treasury Client Portal v2)
-- ============================================================================

INSERT INTO public.profiles (id, email, full_name, role, company, professional_title, timezone, bio, onboarded, is_demo)
VALUES
  ('demo-client-elena', 'elena.vance@meridianlabs.io', 'Elena Vance', 'client', 'Meridian Labs', 'VP of Product', 'America/New_York (EST)', 'Leading product strategy and client-facing treasury tools at Meridian Labs.', TRUE, TRUE),
  ('demo-freelancer-marcus', 'marcus.lindqvist@studio-nord.dev', 'Marcus Lindqvist', 'freelancer', 'Studio Nord', 'Principal Product Engineer · Next.js & FinTech UI', 'CET (UTC+1)', 'Former staff frontend architect specializing in multi-entity B2B SaaS portals and gated visual delivery.', TRUE, TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.projects (
  id, title, category, status, client_id, client_name, client_company,
  lead_freelancer_id, brief_version, current_phase, summary,
  target_start_date, target_end_date, cadence, clarity_score, is_demo
)
VALUES (
  'proj-northstar',
  'Northstar Treasury Client Portal v2',
  'Web Application · FinTech SaaS',
  'awaiting_approval',
  'demo-client-elena',
  'Elena Vance',
  'Meridian Labs',
  'demo-freelancer-marcus',
  'v1.0 (Confirmed)',
  'Phase 2 · Core Delivery',
  'Multi-entity B2B treasury portal with US/EU switching, 90-day cashflow projections, dual-signoff approval queue, and one-click CSV audit export.',
  '2026-11-24',
  '2026-12-28',
  'Weekly gated milestone review',
  86,
  TRUE
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.milestones (
  id, project_id, phase_number, phase_title, title, description,
  assigned_specialist, due_date, status, progress, deliverables, review_screenshot_id
)
VALUES
  (
    'ms-101', 'proj-northstar', 1, 'Phase 1 · Architecture & Shell',
    'Entity Navigation & Midnight Token Foundation',
    'Responsive layout shell, US/EU entity context switching, and accessible dark-mode tokens.',
    'Marcus Lindqvist', '2026-12-01', 'Approved', 100,
    '[{"id":"del-1","label":"Responsive sidebar & topbar shell","completed":true},{"id":"del-2","label":"US + EU entity context switcher","completed":true},{"id":"del-3","label":"WCAG AA dark contrast verification","completed":true}]'::jsonb,
    NULL
  ),
  (
    'ms-102', 'proj-northstar', 2, 'Phase 2 · Core Treasury Dashboard',
    'Cashflow Projection & Dual-Signoff Queue',
    'KPI grid, 90-day projection spline visualization, and pending dual-signoff transfer queue.',
    'Marcus Lindqvist', '2026-12-09', 'In Review', 92,
    '[{"id":"del-4","label":"4 KPI summary cards with SLA badges","completed":true},{"id":"del-5","label":"90-day cashflow projection spline chart","completed":true},{"id":"del-6","label":"Dual-signoff queue & ledger table","completed":true}]'::jsonb,
    'scr-01'
  ),
  (
    'ms-103', 'proj-northstar', 3, 'Phase 3 · Audit Exports & QA',
    'CSV Audit Engine & Edge-Case Polish',
    'Locked until Phase 2 receives client visual approval. Includes CSV audit export and final responsive QA.',
    'Marcus Lindqvist', '2026-12-20', 'Not Started', 0,
    '[{"id":"del-7","label":"One-click CSV audit export","completed":false},{"id":"del-8","label":"Empty & error state coverage","completed":false},{"id":"del-9","label":"Final responsive QA signoff","completed":false}]'::jsonb,
    NULL
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.review_previews (
  id, project_id, milestone_id, title, version, image_url, live_preview_url, viewport, kind, uploaded_by
)
VALUES (
  'scr-01', 'proj-northstar', 'ms-102',
  'Global Treasury Overview — Desktop v2.4', 'v2.4',
  '/mockups/fintech-dashboard-v2.svg',
  'https://northstar-preview.example.com',
  '1440 × 900 Desktop', 'screenshot', 'Marcus Lindqvist'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.visual_annotations (
  id, screenshot_id, project_id, milestone_id, index_number, shape, x, y, width, height,
  author_name, author_role, comment, status, ai_interpretation
)
VALUES
  (
    'ann-01', 'scr-01', 'proj-northstar', 'ms-102', 1, 'pin', 47, 19, NULL, NULL,
    'Elena Vance', 'Client',
    'Can we make the ''2 SLA Urgent'' warning badge clickable so controllers jump straight to the urgent items inside the Signoff Queue?',
    'Interpreted',
    '{"summary":"Link the ''2 SLA Urgent'' status pill in the Pending Dual-Signoff KPI card to apply an urgent filter or scroll-focus the Signoff Queue.","proposedAction":"Convert KPI status badge into an interactive button that sets queueFilter = ''urgent'' and smoothly highlights matching rows.","affectedComponent":"TreasuryKpiGrid / SignoffQueuePanel","impactLevel":"Low","briefContextRef":"Confirmed: Dual-signoff approval workflow for high-value transfers.","isAiSuggestion":true,"specialistReviewState":"pending_specialist"}'::jsonb
  ),
  (
    'ann-02', 'scr-01', 'proj-northstar', 'ms-102', 2, 'region', 24, 31, 45, 30,
    'Elena Vance', 'Client',
    'Inside the 90-day cashflow chart area, add a hover tooltip showing exact EUR vs USD breakdown for each data point.',
    'Accepted',
    '{"summary":"Add an interactive chart crosshair tooltip displaying date, total consolidated balance, and USD/EUR currency split.","proposedAction":"Attach hover crosshair state to the 90-day projection SVG path with formatted currency breakdown popover.","affectedComponent":"CashflowProjectionChart","impactLevel":"Medium","briefContextRef":"Confirmed: US and EU consolidated entities + 90-day cashflow chart.","isAiSuggestion":true,"specialistReviewState":"accepted"}'::jsonb
  )
ON CONFLICT (id) DO NOTHING;
