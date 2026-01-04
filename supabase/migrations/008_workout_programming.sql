-- Migration: Workout Programming
-- Adds workout templates, completed workouts, exercise logs, and preferences

-- =============================================
-- WORKOUT TEMPLATES (seeded from programs)
-- =============================================
CREATE TABLE public.workout_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id TEXT NOT NULL,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('strength_priority', 'strength_accessory', 'cardio_liss', 'cardio_hiit', 'active_recovery')),
  estimated_minutes INTEGER NOT NULL DEFAULT 45,
  exercises JSONB NOT NULL DEFAULT '[]'::jsonb,
  equipment_required TEXT[] DEFAULT ARRAY[]::TEXT[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Index for looking up templates by program
CREATE INDEX idx_workout_templates_program ON public.workout_templates(program_id);

-- =============================================
-- USER WORKOUT PREFERENCES
-- =============================================
CREATE TABLE public.workout_preferences (
  user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  lifting_days_per_week INTEGER NOT NULL DEFAULT 4 CHECK (lifting_days_per_week BETWEEN 2 AND 6),
  cardio_days_per_week INTEGER NOT NULL DEFAULT 2 CHECK (cardio_days_per_week BETWEEN 0 AND 4),
  equipment_available TEXT NOT NULL DEFAULT 'gym' CHECK (equipment_available IN ('gym', 'home', 'both')),
  preferred_split TEXT CHECK (preferred_split IN ('full_body', 'upper_lower', 'ppl', 'bro_split')),
  default_rest_compound INTEGER NOT NULL DEFAULT 120,
  default_rest_isolation INTEGER NOT NULL DEFAULT 60,
  audio_cue_type TEXT NOT NULL DEFAULT 'beep' CHECK (audio_cue_type IN ('beep', 'voice', 'vibrate', 'none')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =============================================
-- USER'S WEEKLY WORKOUT QUEUE
-- =============================================
CREATE TABLE public.weekly_workouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  week_start DATE NOT NULL,
  workout_template_id UUID REFERENCES public.workout_templates(id) ON DELETE SET NULL,
  workout_type TEXT NOT NULL CHECK (workout_type IN ('strength_priority', 'strength_accessory', 'cardio_liss', 'cardio_hiit', 'active_recovery')),
  workout_name TEXT NOT NULL,
  is_priority BOOLEAN NOT NULL DEFAULT false,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, week_start, workout_template_id)
);

-- Index for fetching user's weekly workouts
CREATE INDEX idx_weekly_workouts_user_week ON public.weekly_workouts(user_id, week_start);

-- =============================================
-- COMPLETED WORKOUT LOGS
-- =============================================
CREATE TABLE public.completed_workouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  workout_template_id UUID REFERENCES public.workout_templates(id) ON DELETE SET NULL,
  weekly_workout_id UUID REFERENCES public.weekly_workouts(id) ON DELETE SET NULL,
  workout_date DATE NOT NULL,
  workout_name TEXT NOT NULL,
  completion_type TEXT NOT NULL DEFAULT 'quick' CHECK (completion_type IN ('quick', 'partial', 'full')),
  duration_minutes INTEGER,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  notes TEXT,
  energy_level INTEGER CHECK (energy_level BETWEEN 1 AND 5),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Index for user's workout history
CREATE INDEX idx_completed_workouts_user_date ON public.completed_workouts(user_id, workout_date DESC);

-- =============================================
-- INDIVIDUAL EXERCISE LOGS (optional detailed tracking)
-- =============================================
CREATE TABLE public.exercise_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  completed_workout_id UUID NOT NULL REFERENCES public.completed_workouts(id) ON DELETE CASCADE,
  exercise_id TEXT NOT NULL,
  exercise_name TEXT NOT NULL,
  sets JSONB NOT NULL DEFAULT '[]'::jsonb,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Index for fetching exercise logs by workout
CREATE INDEX idx_exercise_logs_workout ON public.exercise_logs(completed_workout_id);
-- Index for fetching exercise history for progressive overload
CREATE INDEX idx_exercise_logs_exercise ON public.exercise_logs(exercise_id);

-- =============================================
-- USER EXERCISE PREFERENCES (swaps)
-- =============================================
CREATE TABLE public.exercise_preferences (
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  original_exercise_id TEXT NOT NULL,
  replacement_exercise_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, original_exercise_id)
);

-- =============================================
-- HELPER FUNCTIONS
-- =============================================

-- Function to get user's last exercise performance
CREATE OR REPLACE FUNCTION get_last_exercise_performance(
  p_user_id UUID,
  p_exercise_id TEXT
) RETURNS TABLE (
  workout_date DATE,
  sets JSONB,
  notes TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    cw.workout_date,
    el.sets,
    el.notes
  FROM exercise_logs el
  JOIN completed_workouts cw ON cw.id = el.completed_workout_id
  WHERE cw.user_id = p_user_id
    AND el.exercise_id = p_exercise_id
  ORDER BY cw.workout_date DESC
  LIMIT 1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get user's workout count for current week
CREATE OR REPLACE FUNCTION get_weekly_workout_count(
  p_user_id UUID,
  p_week_start DATE
) RETURNS INTEGER AS $$
BEGIN
  RETURN (
    SELECT COUNT(*)::INTEGER
    FROM completed_workouts
    WHERE user_id = p_user_id
      AND workout_date >= p_week_start
      AND workout_date < p_week_start + INTERVAL '7 days'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================
-- ROW LEVEL SECURITY
-- =============================================

ALTER TABLE public.workout_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_workouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.completed_workouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exercise_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exercise_preferences ENABLE ROW LEVEL SECURITY;

-- Workout templates are readable by all authenticated users (they're shared)
CREATE POLICY "Workout templates are viewable by authenticated users"
  ON public.workout_templates FOR SELECT
  TO authenticated
  USING (true);

-- Workout preferences - users can only access their own
CREATE POLICY "Users can view their own workout preferences"
  ON public.workout_preferences FOR SELECT
  TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can insert their own workout preferences"
  ON public.workout_preferences FOR INSERT
  TO authenticated
  WITH CHECK (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can update their own workout preferences"
  ON public.workout_preferences FOR UPDATE
  TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

-- Weekly workouts - users can only access their own
CREATE POLICY "Users can view their own weekly workouts"
  ON public.weekly_workouts FOR SELECT
  TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can insert their own weekly workouts"
  ON public.weekly_workouts FOR INSERT
  TO authenticated
  WITH CHECK (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can update their own weekly workouts"
  ON public.weekly_workouts FOR UPDATE
  TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

-- Completed workouts - users can only access their own
CREATE POLICY "Users can view their own completed workouts"
  ON public.completed_workouts FOR SELECT
  TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can insert their own completed workouts"
  ON public.completed_workouts FOR INSERT
  TO authenticated
  WITH CHECK (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can update their own completed workouts"
  ON public.completed_workouts FOR UPDATE
  TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

-- Exercise logs - users can only access their own (via completed_workouts)
CREATE POLICY "Users can view their own exercise logs"
  ON public.exercise_logs FOR SELECT
  TO authenticated
  USING (completed_workout_id IN (
    SELECT id FROM completed_workouts
    WHERE user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub')
  ));

CREATE POLICY "Users can insert their own exercise logs"
  ON public.exercise_logs FOR INSERT
  TO authenticated
  WITH CHECK (completed_workout_id IN (
    SELECT id FROM completed_workouts
    WHERE user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub')
  ));

-- Exercise preferences - users can only access their own
CREATE POLICY "Users can view their own exercise preferences"
  ON public.exercise_preferences FOR SELECT
  TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can insert their own exercise preferences"
  ON public.exercise_preferences FOR INSERT
  TO authenticated
  WITH CHECK (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can update their own exercise preferences"
  ON public.exercise_preferences FOR UPDATE
  TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can delete their own exercise preferences"
  ON public.exercise_preferences FOR DELETE
  TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));
