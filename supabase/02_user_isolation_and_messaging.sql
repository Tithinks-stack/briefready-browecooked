-- ============================================================================
-- BriefReady Migration 02: Strict User Isolation RLS + Persistent Messaging
-- Run this in Supabase Dashboard -> SQL Editor -> New query
-- ============================================================================

-- 1. Conversations table (Client <-> Freelancer/Developer threads)
CREATE TABLE IF NOT EXISTS public.conversations (
  id TEXT PRIMARY KEY,
  project_id TEXT REFERENCES public.projects(id) ON DELETE SET NULL,
  project_title TEXT NOT NULL DEFAULT 'Direct Collaboration',
  client_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  freelancer_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  client_name TEXT NOT NULL DEFAULT '',
  freelancer_name TEXT NOT NULL DEFAULT '',
  freelancer_title TEXT NOT NULL DEFAULT 'Lead Specialist',
  avatar_color TEXT NOT NULL DEFAULT 'from-indigo-400 to-violet-500',
  client_unread_count INTEGER NOT NULL DEFAULT 0,
  freelancer_unread_count INTEGER NOT NULL DEFAULT 0,
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Messages table (Persisted chat messages inside a conversation)
CREATE TABLE IF NOT EXISTS public.messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  sender_name TEXT NOT NULL,
  sender_role TEXT NOT NULL CHECK (sender_role IN ('client', 'specialist')),
  content TEXT NOT NULL,
  attachment_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_conversations_client_id ON public.conversations(client_id);
CREATE INDEX IF NOT EXISTS idx_conversations_freelancer_id ON public.conversations(freelancer_id);
CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON public.messages(conversation_id, created_at);

-- 3. Enable RLS and Grants
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.profiles, public.projects, public.milestones, public.review_previews, public.visual_annotations, public.conversations, public.messages TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.profiles, public.projects, public.milestones, public.review_previews, public.visual_annotations, public.conversations, public.messages TO authenticated, anon;

-- 4. Tighten RLS policies so authenticated users NEVER see demo rows or other users' private rows,
--    while unauthenticated/demo sessions (auth.uid() IS NULL) remain scoped strictly to is_demo = TRUE.

-- Profiles
DROP POLICY IF EXISTS "profiles_read_own_or_demo" ON public.profiles;
CREATE POLICY "profiles_read_own_or_demo" ON public.profiles
  FOR SELECT USING (
    (auth.uid() IS NULL AND is_demo = TRUE)
    OR auth.uid()::text = id
  );

DROP POLICY IF EXISTS "profiles_upsert_own" ON public.profiles;
CREATE POLICY "profiles_upsert_own" ON public.profiles
  FOR ALL USING (auth.uid()::text = id)
  WITH CHECK (auth.uid()::text = id AND is_demo = FALSE);

-- Projects
DROP POLICY IF EXISTS "projects_access_own_or_demo" ON public.projects;
CREATE POLICY "projects_access_own_or_demo" ON public.projects
  FOR ALL USING (
    (auth.uid() IS NULL AND is_demo = TRUE)
    OR (
      is_demo = FALSE
      AND (auth.uid()::text = client_id OR auth.uid()::text = lead_freelancer_id)
    )
  )
  WITH CHECK (
    (auth.uid() IS NULL AND is_demo = TRUE)
    OR (
      is_demo = FALSE
      AND (auth.uid()::text = client_id OR auth.uid()::text = lead_freelancer_id)
    )
  );

-- Milestones
DROP POLICY IF EXISTS "milestones_access_via_project" ON public.milestones;
CREATE POLICY "milestones_access_via_project" ON public.milestones
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = milestones.project_id
        AND (
          (auth.uid() IS NULL AND p.is_demo = TRUE)
          OR (p.is_demo = FALSE AND (auth.uid()::text = p.client_id OR auth.uid()::text = p.lead_freelancer_id))
        )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = milestones.project_id
        AND (
          (auth.uid() IS NULL AND p.is_demo = TRUE)
          OR (p.is_demo = FALSE AND (auth.uid()::text = p.client_id OR auth.uid()::text = p.lead_freelancer_id))
        )
    )
  );

-- Review previews
DROP POLICY IF EXISTS "previews_access_via_project" ON public.review_previews;
CREATE POLICY "previews_access_via_project" ON public.review_previews
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = review_previews.project_id
        AND (
          (auth.uid() IS NULL AND p.is_demo = TRUE)
          OR (p.is_demo = FALSE AND (auth.uid()::text = p.client_id OR auth.uid()::text = p.lead_freelancer_id))
        )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = review_previews.project_id
        AND (
          (auth.uid() IS NULL AND p.is_demo = TRUE)
          OR (p.is_demo = FALSE AND (auth.uid()::text = p.client_id OR auth.uid()::text = p.lead_freelancer_id))
        )
    )
  );

-- Visual annotations
DROP POLICY IF EXISTS "annotations_access_via_project" ON public.visual_annotations;
CREATE POLICY "annotations_access_via_project" ON public.visual_annotations
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = visual_annotations.project_id
        AND (
          (auth.uid() IS NULL AND p.is_demo = TRUE)
          OR (p.is_demo = FALSE AND (auth.uid()::text = p.client_id OR auth.uid()::text = p.lead_freelancer_id))
        )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = visual_annotations.project_id
        AND (
          (auth.uid() IS NULL AND p.is_demo = TRUE)
          OR (p.is_demo = FALSE AND (auth.uid()::text = p.client_id OR auth.uid()::text = p.lead_freelancer_id))
        )
    )
  );

-- Conversations RLS
DROP POLICY IF EXISTS "conversations_access_participants_or_demo" ON public.conversations;
CREATE POLICY "conversations_access_participants_or_demo" ON public.conversations
  FOR ALL USING (
    (auth.uid() IS NULL AND is_demo = TRUE)
    OR (
      is_demo = FALSE
      AND (auth.uid()::text = client_id OR auth.uid()::text = freelancer_id)
    )
  )
  WITH CHECK (
    (auth.uid() IS NULL AND is_demo = TRUE)
    OR (
      is_demo = FALSE
      AND (auth.uid()::text = client_id OR auth.uid()::text = freelancer_id)
    )
  );

-- Messages RLS
DROP POLICY IF EXISTS "messages_select_via_conversation" ON public.messages;
CREATE POLICY "messages_select_via_conversation" ON public.messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = messages.conversation_id
        AND (
          (auth.uid() IS NULL AND c.is_demo = TRUE)
          OR (c.is_demo = FALSE AND (auth.uid()::text = c.client_id OR auth.uid()::text = c.freelancer_id))
        )
    )
  );

DROP POLICY IF EXISTS "messages_insert_via_conversation" ON public.messages;
CREATE POLICY "messages_insert_via_conversation" ON public.messages
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = messages.conversation_id
        AND (
          (auth.uid() IS NULL AND c.is_demo = TRUE)
          OR (
            c.is_demo = FALSE
            AND auth.uid()::text = messages.sender_id
            AND (auth.uid()::text = c.client_id OR auth.uid()::text = c.freelancer_id)
          )
        )
    )
  );

-- 5. Enable Realtime on conversations and messages (idempotent)
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['conversations', 'messages']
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

-- 6. Seed demo conversation for Judging Demo (Northstar Treasury Client Portal v2)
INSERT INTO public.conversations (
  id, project_id, project_title, client_id, freelancer_id,
  client_name, freelancer_name, freelancer_title, avatar_color,
  client_unread_count, freelancer_unread_count, is_demo
)
VALUES (
  'conv-demo-northstar',
  'proj-northstar',
  'Northstar Treasury Client Portal v2',
  'demo-client-elena',
  'demo-freelancer-marcus',
  'Elena Vance',
  'Marcus Lindqvist',
  'Principal Product Engineer · Next.js & FinTech UI',
  'from-indigo-400 to-violet-500',
  1,
  0,
  TRUE
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.messages (
  id, conversation_id, sender_id, sender_name, sender_role, content
)
VALUES
  (
    'msg-demo-1',
    'conv-demo-northstar',
    'demo-freelancer-marcus',
    'Marcus Lindqvist',
    'specialist',
    'Uploaded v2.4 of the Global Treasury Overview! Please pin any visual refinements directly on the review canvas.'
  ),
  (
    'msg-demo-2',
    'conv-demo-northstar',
    'demo-client-elena',
    'Elena Vance',
    'client',
    'Thanks Marcus! I added two pins on the SLA badge and the 90-day cashflow chart tooltip.'
  )
ON CONFLICT (id) DO NOTHING;

