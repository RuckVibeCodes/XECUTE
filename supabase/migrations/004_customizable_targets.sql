-- Migration: 004_customizable_targets
-- Description: Add customizable water goal to user profile

-- =============================================
-- USER PROFILE ADDITIONS FOR WATER GOAL
-- =============================================

ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS water_goal_oz INTEGER DEFAULT 100
  CHECK (water_goal_oz IS NULL OR (water_goal_oz >= 32 AND water_goal_oz <= 200));
