-- ============================================================================
-- BriefReady Migration: Clean Dynamic Multi-User Workspace & Persistence
-- Date: 2026-12-06
-- Purpose:
--   1. Remove all static demo users/projects/milestones/previews/annotations
--   2. Enforce strict per-user RLS (no is_demo bypass) on core workspace tables
--   3. Add dynamic per-user workspace tables (notes, kanban tasks, notifications,
--      activity logs, conversations, and messages)
-- ============================================================================

-- 1. Purge legacy static demo seed records cleanly
DELETE FROM public.visual_annotations
WHERE project_id = 'proj-northstar'
   OR id IN ('ann-01', 'ann-02');

DELETE FROM public.review_previews
WHERE project_id = 'proj-northstar'
   OR id = 'scr-01';

DELETE FROM public.milestones
WHERE project_id = 'proj-northstar'
   OR id IN ('ms-101', 'ms-102', 'ms-103');

DELETE FROM public.projects
WHERE is_demo = TRUE
   OR id = 'proj-northstar';

DELETE FROM public.profiles
WHERE is_demo = TRUE
   OR id IN ('demo-client-elena', 'demo-freelancer-marcus');

-- 2. Tighten RLS on existing core tables (strict real-user isolation)
DROP POLICY IF EXISTS "profiles_select_policy" ON public.profiles;
CREATE POLICY "profiles_select_policy" ON public.profiles
  FOR SELECT USING (
    auth.uid()::text = id
    OR public.is_admin()
    OR (
      role = 'freelancer'
      AND EXISTS (
        SELECT 1 FROM public.freelancer_profiles fp
        WHERE fp.user_id = profiles.id AND fp.status = 'approved'
      )
      AND auth.role() = 'authenticated'
    )
    OR EXISTS (
      SELECT 1 FROM public.projects p
      WHERE (p.client_id = auth.uid()::text AND p.lead_freelancer_id = profiles.id)
         OR (p.lead_freelancer_id = auth.uid()::text AND p.client_id = profiles.id)
    )
  );

DROP POLICY IF EXISTS "projects_access_own_or_demo" ON public.projects;
DROP POLICY IF EXISTS "projects_access_own" ON public.projects;
CREATE POLICY "projects_access_own" ON public.projects
  FOR ALL USING (
    public.is_admin()
    OR auth.uid()::text = client_id
    OR auth.uid()::text = lead_freelancer_id
  )
  WITH CHECK (
    public.is_admin()
    OR auth.uid()::text = client_id
    OR auth.uid()::text = lead_freelancer_id
  );

DROP POLICY IF EXISTS "milestones_access_via_project" ON public.milestones;
CREATE POLICY "milestones_access_via_project" ON public.milestones
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = milestones.project_id
        AND (
          public.is_admin()
          OR auth.uid()::text = p.client_id
          OR auth.uid()::text = p.lead_freelancer_id
        )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = milestones.project_id
        AND (
          public.is_admin()
          OR auth.uid()::text = p.client_id
          OR auth.uid()::text = p.lead_freelancer_id
        )
    )
  );

DROP POLICY IF EXISTS "previews_access_via_project" ON public.review_previews;
CREATE POLICY "previews_access_via_project" ON public.review_previews
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = review_previews.project_id
        AND (
          public.is_admin()
          OR auth.uid()::text = p.client_id
          OR auth.uid()::text = p.lead_freelancer_id
        )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = review_previews.project_id
        AND (
          public.is_admin()
          OR auth.uid()::text = p.client_id
          OR auth.uid()::text = p.lead_freelancer_id
        )
    )
  );

DROP POLICY IF EXISTS "annotations_access_via_project" ON public.visual_annotations;
CREATE POLICY "annotations_access_via_project" ON public.visual_annotations
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = visual_annotations.project_id
        AND (
          public.is_admin()
          OR auth.uid()::text = p.client_id
          OR auth.uid()::text = p.lead_freelancer_id
        )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = visual_annotations.project_id
        AND (
          public.is_admin()
          OR auth.uid()::text = p.client_id
          OR auth.uid()::text = p.lead_freelancer_id
        )
    )
  );

-- 3. Dynamic per-user sticky notes
CREATE TABLE IF NOT EXISTS public.workspace_notes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  color TEXT NOT NULL DEFAULT 'lavender',
  style TEXT NOT NULL DEFAULT 'pastel',
  pinned BOOLEAN NOT NULL DEFAULT FALSE,
  reminder_date TEXT,
  rotation DOUBLE PRECISION NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_workspace_notes_user
  ON public.workspace_notes(user_id, created_at DESC);

ALTER TABLE public.workspace_notes ENABLE ROW LEVEL SECURITY;
GRANT ALL ON TABLE public.workspace_notes TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.workspace_notes TO authenticated;

DROP POLICY IF EXISTS "workspace_notes_own" ON public.workspace_notes;
CREATE POLICY "workspace_notes_own" ON public.workspace_notes
  FOR ALL USING (auth.uid()::text = user_id)
  WITH CHECK (auth.uid()::text = user_id);

-- 4. Dynamic per-user kanban sprint tasks
CREATE TABLE IF NOT EXISTS public.workspace_kanban_tasks (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  project TEXT NOT NULL DEFAULT 'General',
  due_date TEXT NOT NULL DEFAULT '',
  priority TEXT NOT NULL DEFAULT 'Medium',
  assignee TEXT NOT NULL DEFAULT '',
  column_id TEXT NOT NULL DEFAULT 'todo' CHECK (column_id IN ('todo', 'in_progress', 'in_review', 'completed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_workspace_kanban_user
  ON public.workspace_kanban_tasks(user_id, created_at DESC);

ALTER TABLE public.workspace_kanban_tasks ENABLE ROW LEVEL SECURITY;
GRANT ALL ON TABLE public.workspace_kanban_tasks TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.workspace_kanban_tasks TO authenticated;

DROP POLICY IF EXISTS "workspace_kanban_own" ON public.workspace_kanban_tasks;
CREATE POLICY "workspace_kanban_own" ON public.workspace_kanban_tasks
  FOR ALL USING (auth.uid()::text = user_id)
  WITH CHECK (auth.uid()::text = user_id);

-- 5. Dynamic per-user notifications
CREATE TABLE IF NOT EXISTS public.workspace_notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  project_id TEXT,
  project_title TEXT,
  action_href TEXT NOT NULL DEFAULT '/dashboard',
  read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_workspace_notifications_user
  ON public.workspace_notifications(user_id, created_at DESC);

ALTER TABLE public.workspace_notifications ENABLE ROW LEVEL SECURITY;
GRANT ALL ON TABLE public.workspace_notifications TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.workspace_notifications TO authenticated;

DROP POLICY IF EXISTS "workspace_notifications_own" ON public.workspace_notifications;
CREATE POLICY "workspace_notifications_own" ON public.workspace_notifications
  FOR ALL USING (auth.uid()::text = user_id)
  WITH CHECK (auth.uid()::text = user_id);

-- 6. Dynamic activity timeline
CREATE TABLE IF NOT EXISTS public.workspace_activity (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  project_id TEXT NOT NULL DEFAULT '',
  project_title TEXT NOT NULL DEFAULT '',
  actor TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'brief',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_workspace_activity_user
  ON public.workspace_activity(user_id, created_at DESC);

ALTER TABLE public.workspace_activity ENABLE ROW LEVEL SECURITY;
GRANT ALL ON TABLE public.workspace_activity TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.workspace_activity TO authenticated;

DROP POLICY IF EXISTS "workspace_activity_own_or_project" ON public.workspace_activity;
CREATE POLICY "workspace_activity_own_or_project" ON public.workspace_activity
  FOR ALL USING (
    auth.uid()::text = user_id
    OR EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = workspace_activity.project_id
        AND (auth.uid()::text = p.client_id OR auth.uid()::text = p.lead_freelancer_id)
    )
  )
  WITH CHECK (
    auth.uid()::text = user_id
  );

-- 7. Dynamic conversations & messages
CREATE TABLE IF NOT EXISTS public.workspace_conversations (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  project_title TEXT NOT NULL,
  client_id TEXT REFERENCES public.profiles(id) ON DELETE CASCADE,
  freelancer_id TEXT REFERENCES public.profiles(id) ON DELETE CASCADE,
  participant_name TEXT NOT NULL,
  participant_title TEXT NOT NULL DEFAULT '',
  participant_avatar_color TEXT NOT NULL DEFAULT 'from-indigo-400 to-violet-500',
  unread_count INTEGER NOT NULL DEFAULT 0,
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_workspace_conversations_participants
  ON public.workspace_conversations(client_id, freelancer_id, last_message_at DESC);

ALTER TABLE public.workspace_conversations ENABLE ROW LEVEL SECURITY;
GRANT ALL ON TABLE public.workspace_conversations TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.workspace_conversations TO authenticated;

DROP POLICY IF EXISTS "workspace_conversations_participants" ON public.workspace_conversations;
CREATE POLICY "workspace_conversations_participants" ON public.workspace_conversations
  FOR ALL USING (
    auth.uid()::text = client_id
    OR auth.uid()::text = freelancer_id
    OR public.is_admin()
  )
  WITH CHECK (
    auth.uid()::text = client_id
    OR auth.uid()::text = freelancer_id
    OR public.is_admin()
  );

CREATE TABLE IF NOT EXISTS public.workspace_messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES public.workspace_conversations(id) ON DELETE CASCADE,
  sender_id TEXT NOT NULL,
  sender_name TEXT NOT NULL,
  sender_role TEXT NOT NULL CHECK (sender_role IN ('client', 'specialist')),
  content TEXT NOT NULL,
  attachment_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_workspace_messages_conv
  ON public.workspace_messages(conversation_id, created_at ASC);

ALTER TABLE public.workspace_messages ENABLE ROW LEVEL SECURITY;
GRANT ALL ON TABLE public.workspace_messages TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.workspace_messages TO authenticated;

DROP POLICY IF EXISTS "workspace_messages_via_conv" ON public.workspace_messages;
CREATE POLICY "workspace_messages_via_conv" ON public.workspace_messages
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.workspace_conversations c
      WHERE c.id = workspace_messages.conversation_id
        AND (auth.uid()::text = c.client_id OR auth.uid()::text = c.freelancer_id OR public.is_admin())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workspace_conversations c
      WHERE c.id = workspace_messages.conversation_id
        AND (auth.uid()::text = c.client_id OR auth.uid()::text = c.freelancer_id OR public.is_admin())
    )
  );
