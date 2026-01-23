-- Standup Generator Database Schema
-- Run this migration to set up all required tables

-- User preferences table
CREATE TABLE IF NOT EXISTS preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  format_style TEXT DEFAULT 'markdown' CHECK (format_style IN ('markdown', 'plain', 'slack')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id)
);

-- Tracked repositories
CREATE TABLE IF NOT EXISTS tracked_repos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  repo_full_name TEXT NOT NULL,
  repo_name TEXT NOT NULL,
  repo_owner TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, repo_full_name)
);

-- Standup history
CREATE TABLE IF NOT EXISTS standups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  yesterday TEXT NOT NULL,
  today TEXT NOT NULL,
  blockers TEXT,
  format_style TEXT NOT NULL CHECK (format_style IN ('markdown', 'plain', 'slack')),
  raw_commits JSONB,
  raw_prs JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- GitHub tokens (for OAuth access)
CREATE TABLE IF NOT EXISTS github_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  access_token TEXT NOT NULL,
  token_type TEXT DEFAULT 'bearer',
  scope TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id)
);

-- Enable Row Level Security on all tables
ALTER TABLE preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE tracked_repos ENABLE ROW LEVEL SECURITY;
ALTER TABLE standups ENABLE ROW LEVEL SECURITY;
ALTER TABLE github_tokens ENABLE ROW LEVEL SECURITY;

-- RLS Policies for preferences
CREATE POLICY "preferences_select_own" ON preferences FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "preferences_insert_own" ON preferences FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "preferences_update_own" ON preferences FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "preferences_delete_own" ON preferences FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for tracked_repos
CREATE POLICY "tracked_repos_select_own" ON tracked_repos FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "tracked_repos_insert_own" ON tracked_repos FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "tracked_repos_update_own" ON tracked_repos FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "tracked_repos_delete_own" ON tracked_repos FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for standups
CREATE POLICY "standups_select_own" ON standups FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "standups_insert_own" ON standups FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "standups_update_own" ON standups FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "standups_delete_own" ON standups FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for github_tokens
CREATE POLICY "github_tokens_select_own" ON github_tokens FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "github_tokens_insert_own" ON github_tokens FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "github_tokens_update_own" ON github_tokens FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "github_tokens_delete_own" ON github_tokens FOR DELETE USING (auth.uid() = user_id);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_preferences_user_id ON preferences(user_id);
CREATE INDEX IF NOT EXISTS idx_tracked_repos_user_id ON tracked_repos(user_id);
CREATE INDEX IF NOT EXISTS idx_standups_user_id ON standups(user_id);
CREATE INDEX IF NOT EXISTS idx_standups_created_at ON standups(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_github_tokens_user_id ON github_tokens(user_id);

-- Trigger function to auto-create preferences on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user_preferences()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.preferences (user_id, format_style)
  VALUES (NEW.id, 'markdown')
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- Drop existing trigger if exists and create new one
DROP TRIGGER IF EXISTS on_auth_user_created_preferences ON auth.users;

CREATE TRIGGER on_auth_user_created_preferences
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user_preferences();
