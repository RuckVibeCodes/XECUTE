-- Migration: 003_personalized_macros
-- Description: Add personalized macro calculation fields, program cycles, and photo session scoping

-- =============================================
-- USER PROFILE ADDITIONS FOR MACRO CALCULATION
-- =============================================

ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS birthdate DATE,
ADD COLUMN IF NOT EXISTS activity_level TEXT CHECK (activity_level IS NULL OR activity_level IN ('sedentary', 'light', 'moderate', 'high')),
ADD COLUMN IF NOT EXISTS goal_rate TEXT CHECK (goal_rate IS NULL OR goal_rate IN ('standard', 'aggressive')) DEFAULT 'standard';

-- =============================================
-- PROGRAM CYCLE TRACKING
-- =============================================

ALTER TABLE public.programs
ADD COLUMN IF NOT EXISTS cycle_number INTEGER DEFAULT 1,
ADD COLUMN IF NOT EXISTS parent_program_id UUID REFERENCES public.programs(id),
ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;

-- =============================================
-- PHOTO SESSION PROGRAM SCOPING
-- =============================================

ALTER TABLE public.photo_sessions
ADD COLUMN IF NOT EXISTS program_id UUID REFERENCES public.programs(id);

-- =============================================
-- INDEXES FOR EFFICIENT QUERIES
-- =============================================

CREATE INDEX IF NOT EXISTS idx_programs_parent ON public.programs(parent_program_id);
CREATE INDEX IF NOT EXISTS idx_programs_user_status ON public.programs(user_id, status);
CREATE INDEX IF NOT EXISTS idx_photo_sessions_program ON public.photo_sessions(program_id);
