-- Water tracking column for daily checkins
-- Tracks daily water intake in ounces

ALTER TABLE daily_checkins
ADD COLUMN IF NOT EXISTS water_oz INTEGER DEFAULT 0;

COMMENT ON COLUMN daily_checkins.water_oz IS 'Daily water intake in ounces';
