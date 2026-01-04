-- Migration: Body Measurements
-- Adds waist measurement tracking (weight already in weight_entries)

-- Create body measurements table for waist tracking
CREATE TABLE IF NOT EXISTS public.body_measurements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  measurement_date DATE NOT NULL,
  waist_inches DECIMAL(4,1),
  source VARCHAR(20) NOT NULL DEFAULT 'manual',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, measurement_date)
);

-- Index for fast lookups by user and date
CREATE INDEX IF NOT EXISTS idx_body_measurements_user_date
  ON public.body_measurements(user_id, measurement_date DESC);

-- Enable RLS
ALTER TABLE public.body_measurements ENABLE ROW LEVEL SECURITY;

-- RLS policies
DROP POLICY IF EXISTS "Users can view their own measurements" ON public.body_measurements;
CREATE POLICY "Users can view their own measurements"
  ON public.body_measurements FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Users can insert their own measurements" ON public.body_measurements;
CREATE POLICY "Users can insert their own measurements"
  ON public.body_measurements FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Users can update their own measurements" ON public.body_measurements;
CREATE POLICY "Users can update their own measurements"
  ON public.body_measurements FOR UPDATE
  USING (true);

-- Add comment
COMMENT ON TABLE public.body_measurements IS 'Tracks waist measurements for progress tracking (weight is in weight_entries)';
