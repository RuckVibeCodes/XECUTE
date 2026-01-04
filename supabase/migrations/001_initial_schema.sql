-- =============================================
-- CREATE XECUTE SCHEMA
-- =============================================
CREATE SCHEMA IF NOT EXISTS xecute;

-- =============================================
-- PROGRAM TEMPLATES (static reference data)
-- =============================================
CREATE TABLE xecute.program_templates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  duration_weeks INTEGER NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed the single MVP template
INSERT INTO xecute.program_templates (id, name, description, duration_weeks) VALUES
  ('fat-loss-12-week', '12-Week Fat Loss', 'Structured fat loss program with morning training focus', 12);

-- =============================================
-- USERS (extends Clerk auth)
-- =============================================
CREATE TABLE xecute.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clerk_id TEXT UNIQUE NOT NULL,
  email TEXT NOT NULL,
  sex TEXT CHECK (sex IN ('male', 'female', 'prefer_not_to_say')),
  current_weight_lbs DECIMAL(5,1),
  target_weight_lbs DECIMAL(5,1),
  height_inches INTEGER,
  timezone TEXT DEFAULT 'America/New_York',
  onboarding_completed BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- PROGRAMS (user's active program instance)
-- =============================================
CREATE TABLE xecute.programs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES xecute.users(id) ON DELETE CASCADE,
  template_id TEXT REFERENCES xecute.program_templates(id) NOT NULL,
  template_snapshot JSONB NOT NULL,
  name TEXT NOT NULL,
  start_date DATE NOT NULL,
  duration_weeks INTEGER NOT NULL,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'paused', 'completed')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- BNN DEFINITIONS (per program instance)
-- =============================================
CREATE TABLE xecute.bnn_definitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id UUID REFERENCES xecute.programs(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  points INTEGER NOT NULL,
  sort_order INTEGER DEFAULT 0,
  is_primary BOOLEAN DEFAULT true,
  must_complete_before TIME,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- DAILY CHECK-INS (one per day per program)
-- =============================================
CREATE TABLE xecute.daily_checkins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id UUID REFERENCES xecute.programs(id) ON DELETE CASCADE,
  checkin_date DATE NOT NULL,
  daily_score INTEGER DEFAULT 0,
  note TEXT,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(program_id, checkin_date)
);

-- =============================================
-- CHECK-IN ITEMS (individual BNN completions)
-- =============================================
CREATE TABLE xecute.checkin_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  checkin_id UUID REFERENCES xecute.daily_checkins(id) ON DELETE CASCADE,
  bnn_definition_id UUID REFERENCES xecute.bnn_definitions(id) ON DELETE CASCADE,
  completed BOOLEAN DEFAULT false,
  completed_at TIMESTAMPTZ,
  was_late BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(checkin_id, bnn_definition_id)
);

-- =============================================
-- INDEXES
-- =============================================
CREATE INDEX idx_xecute_users_clerk_id ON xecute.users(clerk_id);
CREATE INDEX idx_xecute_programs_user_id ON xecute.programs(user_id);
CREATE INDEX idx_xecute_programs_template_id ON xecute.programs(template_id);
CREATE INDEX idx_xecute_programs_user_status ON xecute.programs(user_id, status);
CREATE INDEX idx_xecute_daily_checkins_program_date ON xecute.daily_checkins(program_id, checkin_date);
CREATE INDEX idx_xecute_checkin_items_checkin_id ON xecute.checkin_items(checkin_id);

-- =============================================
-- ROW LEVEL SECURITY
-- =============================================
ALTER TABLE xecute.program_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE xecute.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE xecute.programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE xecute.bnn_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE xecute.daily_checkins ENABLE ROW LEVEL SECURITY;
ALTER TABLE xecute.checkin_items ENABLE ROW LEVEL SECURITY;

-- Program templates are readable by all (public reference data)
CREATE POLICY "Templates are publicly readable" ON xecute.program_templates
  FOR SELECT USING (true);

-- Users policies
CREATE POLICY "Users can view own data" ON xecute.users
  FOR SELECT USING (true);

CREATE POLICY "Users can insert own data" ON xecute.users
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Users can update own data" ON xecute.users
  FOR UPDATE USING (true);

-- Programs policies
CREATE POLICY "Users can view own programs" ON xecute.programs
  FOR SELECT USING (true);

CREATE POLICY "Users can insert own programs" ON xecute.programs
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Users can update own programs" ON xecute.programs
  FOR UPDATE USING (true);

-- BNN definitions policies
CREATE POLICY "Users can view own bnn definitions" ON xecute.bnn_definitions
  FOR SELECT USING (true);

CREATE POLICY "Users can insert own bnn definitions" ON xecute.bnn_definitions
  FOR INSERT WITH CHECK (true);

-- Daily checkins policies
CREATE POLICY "Users can view own checkins" ON xecute.daily_checkins
  FOR SELECT USING (true);

CREATE POLICY "Users can insert own checkins" ON xecute.daily_checkins
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Users can update own checkins" ON xecute.daily_checkins
  FOR UPDATE USING (true);

-- Checkin items policies
CREATE POLICY "Users can view own checkin items" ON xecute.checkin_items
  FOR SELECT USING (true);

CREATE POLICY "Users can insert own checkin items" ON xecute.checkin_items
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Users can update own checkin items" ON xecute.checkin_items
  FOR UPDATE USING (true);

-- =============================================
-- UPDATED_AT TRIGGER (in xecute schema)
-- =============================================
CREATE OR REPLACE FUNCTION xecute.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON xecute.users
    FOR EACH ROW
    EXECUTE FUNCTION xecute.update_updated_at_column();

CREATE TRIGGER update_programs_updated_at
    BEFORE UPDATE ON xecute.programs
    FOR EACH ROW
    EXECUTE FUNCTION xecute.update_updated_at_column();

CREATE TRIGGER update_daily_checkins_updated_at
    BEFORE UPDATE ON xecute.daily_checkins
    FOR EACH ROW
    EXECUTE FUNCTION xecute.update_updated_at_column();

CREATE TRIGGER update_checkin_items_updated_at
    BEFORE UPDATE ON xecute.checkin_items
    FOR EACH ROW
    EXECUTE FUNCTION xecute.update_updated_at_column();
