/*
# Phase 4: AI Mentor chat — conversations and messages

## Plain-English summary
Adds private chat storage so signed-in users can talk to the Course Compass AI
mentor and keep their conversation history. Each user can have multiple
conversations; each conversation holds ordered messages. All access is
owner-scoped.

## 1. New Tables
- `chat_conversations`
  - `id` (uuid, primary key)
  - `user_id` (uuid, not null, default auth.uid(), cascade delete)
  - `title` (text, not null, default 'New conversation')
  - `created_at`, `updated_at` (timestamptz)

- `chat_messages`
  - `id` (uuid, primary key)
  - `conversation_id` (uuid, not null, cascade delete)
  - `role` (text, not null) — 'user' or 'assistant'
  - `content` (text, not null) — the message text
  - `created_at` (timestamptz)

## 2. Security
- RLS enabled on both; authenticated-only; owner-scoped via auth.uid().
- Message access is scoped through the parent conversation's ownership.
- CHECK constraint on role keeps only valid values.
- Indexes on user_id and conversation_id.
*/

CREATE TABLE IF NOT EXISTS public.chat_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'New conversation',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.chat_conversations(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user', 'assistant')),
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.chat_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.chat_conversations TO authenticated;
GRANT SELECT, INSERT ON public.chat_messages TO authenticated;

DROP POLICY IF EXISTS "select_own_conversations" ON public.chat_conversations;
CREATE POLICY "select_own_conversations" ON public.chat_conversations FOR SELECT
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_conversations" ON public.chat_conversations;
CREATE POLICY "insert_own_conversations" ON public.chat_conversations FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_conversations" ON public.chat_conversations;
CREATE POLICY "update_own_conversations" ON public.chat_conversations FOR UPDATE
TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_conversations" ON public.chat_conversations;
CREATE POLICY "delete_own_conversations" ON public.chat_conversations FOR DELETE
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "select_own_messages" ON public.chat_messages;
CREATE POLICY "select_own_messages" ON public.chat_messages FOR SELECT
TO authenticated USING (
  EXISTS (SELECT 1 FROM public.chat_conversations c WHERE c.id = conversation_id AND c.user_id = auth.uid())
);

DROP POLICY IF EXISTS "insert_own_messages" ON public.chat_messages;
CREATE POLICY "insert_own_messages" ON public.chat_messages FOR INSERT
TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM public.chat_conversations c WHERE c.id = conversation_id AND c.user_id = auth.uid())
);

CREATE INDEX IF NOT EXISTS idx_chat_conversations_user ON public.chat_conversations(user_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_conversation ON public.chat_messages(conversation_id, created_at);