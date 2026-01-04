-- Migration: Coach X System
-- Adds check-ins, conversations, messages, notification preferences, nutrition phases, and workout sessions

-- =============================================
-- COACH CHECK-INS (daily/weekly accountability)
-- =============================================
CREATE TABLE public.coach_checkins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  checkin_type TEXT NOT NULL CHECK (checkin_type IN ('daily_morning', 'daily_evening', 'weekly')),
  checkin_date DATE NOT NULL,
  response TEXT CHECK (response IN ('great', 'okay', 'struggled', 'skipped')),
  notes TEXT,
  coach_response TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Index for fetching user's check-ins by date
CREATE INDEX idx_coach_checkins_user_date ON public.coach_checkins(user_id, checkin_date DESC);
-- Index for fetching check-ins by type
CREATE INDEX idx_coach_checkins_type ON public.coach_checkins(user_id, checkin_type, checkin_date DESC);

-- =============================================
-- NOTIFICATION PREFERENCES
-- =============================================
CREATE TABLE public.notification_preferences (
  user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  morning_enabled BOOLEAN NOT NULL DEFAULT true,
  morning_time TIME NOT NULL DEFAULT '08:00',
  evening_enabled BOOLEAN NOT NULL DEFAULT true,
  evening_time TIME NOT NULL DEFAULT '20:00',
  weekly_enabled BOOLEAN NOT NULL DEFAULT true,
  push_token TEXT,
  device_platform TEXT CHECK (device_platform IN ('ios', 'android', 'web')),
  timezone TEXT NOT NULL DEFAULT 'America/New_York',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =============================================
-- COACH CONVERSATIONS (Ask Coach X chat)
-- =============================================
CREATE TABLE public.coach_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  title TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Index for fetching user's conversations
CREATE INDEX idx_coach_conversations_user ON public.coach_conversations(user_id, updated_at DESC);

-- =============================================
-- COACH MESSAGES (individual chat messages)
-- =============================================
CREATE TABLE public.coach_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.coach_conversations(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Index for fetching messages in a conversation
CREATE INDEX idx_coach_messages_conversation ON public.coach_messages(conversation_id, created_at);

-- =============================================
-- NUTRITION PHASES (4-week macro adjustment cycles)
-- =============================================
CREATE TABLE public.nutrition_phases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  phase_number INTEGER NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE,
  starting_calories INTEGER,
  ending_calories INTEGER,
  starting_protein INTEGER,
  ending_protein INTEGER,
  starting_weight DECIMAL(5,2),
  ending_weight DECIMAL(5,2),
  target_weekly_change DECIMAL(3,2), -- e.g., -1.0 for losing 1 lb/week
  actual_weekly_change DECIMAL(3,2),
  recommendation TEXT,
  user_decision TEXT CHECK (user_decision IN ('accepted', 'declined', 'modified', 'pending')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Index for fetching user's phases
CREATE INDEX idx_nutrition_phases_user ON public.nutrition_phases(user_id, phase_number DESC);

-- =============================================
-- WORKOUT SESSIONS (guided workout tracking)
-- =============================================
CREATE TABLE public.workout_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  completed_workout_id UUID REFERENCES public.completed_workouts(id) ON DELETE SET NULL,
  workout_name TEXT NOT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  total_volume INTEGER, -- Total lbs lifted
  total_sets INTEGER,
  total_reps INTEGER,
  avg_rpe DECIMAL(3,1),
  notes TEXT,
  coach_summary TEXT -- AI-generated post-workout message
);

-- Index for fetching user's sessions
CREATE INDEX idx_workout_sessions_user ON public.workout_sessions(user_id, started_at DESC);

-- =============================================
-- ADD RPE TO EXERCISE LOGS (if not exists)
-- =============================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'exercise_logs' AND column_name = 'rpe'
  ) THEN
    ALTER TABLE public.exercise_logs ADD COLUMN rpe SMALLINT CHECK (rpe BETWEEN 1 AND 10);
  END IF;
END $$;

-- =============================================
-- HELPER FUNCTIONS
-- =============================================

-- Function to get user's weekly summary stats
CREATE OR REPLACE FUNCTION get_weekly_summary(
  p_user_id UUID,
  p_week_start DATE
) RETURNS TABLE (
  workouts_completed INTEGER,
  avg_calories INTEGER,
  avg_protein INTEGER,
  weight_start DECIMAL(5,2),
  weight_end DECIMAL(5,2),
  checkins_completed INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    (SELECT COUNT(*)::INTEGER FROM completed_workouts
     WHERE user_id = p_user_id
       AND workout_date >= p_week_start
       AND workout_date < p_week_start + INTERVAL '7 days') as workouts_completed,
    (SELECT COALESCE(AVG(calories)::INTEGER, 0) FROM food_logs
     WHERE user_id = p_user_id
       AND log_date >= p_week_start
       AND log_date < p_week_start + INTERVAL '7 days') as avg_calories,
    (SELECT COALESCE(AVG(protein_g)::INTEGER, 0) FROM food_logs
     WHERE user_id = p_user_id
       AND log_date >= p_week_start
       AND log_date < p_week_start + INTERVAL '7 days') as avg_protein,
    (SELECT weight_lbs FROM weight_logs
     WHERE user_id = p_user_id
       AND log_date >= p_week_start
       AND log_date < p_week_start + INTERVAL '7 days'
     ORDER BY log_date ASC LIMIT 1) as weight_start,
    (SELECT weight_lbs FROM weight_logs
     WHERE user_id = p_user_id
       AND log_date >= p_week_start
       AND log_date < p_week_start + INTERVAL '7 days'
     ORDER BY log_date DESC LIMIT 1) as weight_end,
    (SELECT COUNT(*)::INTEGER FROM coach_checkins
     WHERE user_id = p_user_id
       AND checkin_date >= p_week_start
       AND checkin_date < p_week_start + INTERVAL '7 days'
       AND response IS NOT NULL) as checkins_completed;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get current nutrition phase
CREATE OR REPLACE FUNCTION get_current_phase(p_user_id UUID)
RETURNS public.nutrition_phases AS $$
BEGIN
  RETURN (
    SELECT np.*
    FROM nutrition_phases np
    WHERE np.user_id = p_user_id
      AND np.end_date IS NULL
    ORDER BY np.phase_number DESC
    LIMIT 1
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================
-- ROW LEVEL SECURITY
-- =============================================

ALTER TABLE public.coach_checkins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coach_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coach_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nutrition_phases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_sessions ENABLE ROW LEVEL SECURITY;

-- Coach check-ins policies
CREATE POLICY "Users can view their own check-ins"
  ON public.coach_checkins FOR SELECT
  TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can insert their own check-ins"
  ON public.coach_checkins FOR INSERT
  TO authenticated
  WITH CHECK (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can update their own check-ins"
  ON public.coach_checkins FOR UPDATE
  TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

-- Notification preferences policies
CREATE POLICY "Users can view their own notification preferences"
  ON public.notification_preferences FOR SELECT
  TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can insert their own notification preferences"
  ON public.notification_preferences FOR INSERT
  TO authenticated
  WITH CHECK (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can update their own notification preferences"
  ON public.notification_preferences FOR UPDATE
  TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

-- Coach conversations policies
CREATE POLICY "Users can view their own conversations"
  ON public.coach_conversations FOR SELECT
  TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can insert their own conversations"
  ON public.coach_conversations FOR INSERT
  TO authenticated
  WITH CHECK (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can update their own conversations"
  ON public.coach_conversations FOR UPDATE
  TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can delete their own conversations"
  ON public.coach_conversations FOR DELETE
  TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

-- Coach messages policies (access via conversation ownership)
CREATE POLICY "Users can view messages in their conversations"
  ON public.coach_messages FOR SELECT
  TO authenticated
  USING (conversation_id IN (
    SELECT id FROM coach_conversations
    WHERE user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub')
  ));

CREATE POLICY "Users can insert messages in their conversations"
  ON public.coach_messages FOR INSERT
  TO authenticated
  WITH CHECK (conversation_id IN (
    SELECT id FROM coach_conversations
    WHERE user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub')
  ));

-- Nutrition phases policies
CREATE POLICY "Users can view their own nutrition phases"
  ON public.nutrition_phases FOR SELECT
  TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can insert their own nutrition phases"
  ON public.nutrition_phases FOR INSERT
  TO authenticated
  WITH CHECK (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can update their own nutrition phases"
  ON public.nutrition_phases FOR UPDATE
  TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

-- Workout sessions policies
CREATE POLICY "Users can view their own workout sessions"
  ON public.workout_sessions FOR SELECT
  TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can insert their own workout sessions"
  ON public.workout_sessions FOR INSERT
  TO authenticated
  WITH CHECK (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can update their own workout sessions"
  ON public.workout_sessions FOR UPDATE
  TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt() ->> 'sub'));
