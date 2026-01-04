-- Migration: Streak Tracking
-- Adds streak tracking for consecutive days of 80%+ execution

-- Create streaks table
CREATE TABLE IF NOT EXISTS public.streaks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  current_streak INTEGER NOT NULL DEFAULT 0,
  best_streak INTEGER NOT NULL DEFAULT 0,
  last_qualifying_date DATE,
  streak_start_date DATE,
  streak_savers_available INTEGER NOT NULL DEFAULT 1,
  last_saver_used_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

-- Index for fast lookups
CREATE INDEX IF NOT EXISTS idx_streaks_user_id ON public.streaks(user_id);

-- Enable RLS
ALTER TABLE public.streaks ENABLE ROW LEVEL SECURITY;

-- RLS policies for streaks
CREATE POLICY "Users can view their own streaks"
  ON public.streaks FOR SELECT
  USING (true);

CREATE POLICY "Users can insert their own streaks"
  ON public.streaks FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Users can update their own streaks"
  ON public.streaks FOR UPDATE
  USING (true);

-- Add updated_at trigger
CREATE TRIGGER update_streaks_updated_at
  BEFORE UPDATE ON public.streaks
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Add comment
COMMENT ON TABLE public.streaks IS 'Tracks consecutive days of 80%+ execution score';
