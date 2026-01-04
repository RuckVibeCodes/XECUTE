-- =============================================
-- PHASE 2 FEATURES - Photo Sessions, Integrations, Health Data
-- =============================================

-- =============================================
-- PHOTO SESSIONS (Proof Mode)
-- =============================================
CREATE TABLE photo_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id UUID REFERENCES programs(id) ON DELETE CASCADE,
  session_date DATE NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(program_id, session_date)
);

CREATE TYPE photo_view AS ENUM ('front', 'side', 'back');

CREATE TABLE photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES photo_sessions(id) ON DELETE CASCADE,
  view photo_view NOT NULL,
  storage_path TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(session_id, view)
);

CREATE INDEX idx_photo_sessions_program_id ON photo_sessions(program_id);
CREATE INDEX idx_photos_session_id ON photos(session_id);

-- =============================================
-- INTEGRATIONS (Withings, Terra, etc.)
-- =============================================
CREATE TABLE integrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('withings', 'terra')),
  access_token TEXT, -- encrypted in production
  refresh_token TEXT, -- encrypted in production
  expires_at TIMESTAMPTZ,
  external_user_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, provider)
);

CREATE INDEX idx_integrations_user_id ON integrations(user_id);

-- =============================================
-- WEIGHT ENTRIES (manual or synced from Withings)
-- =============================================
CREATE TABLE weight_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  entry_date DATE NOT NULL,
  weight_lbs DECIMAL(5,1) NOT NULL,
  source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'withings')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, entry_date, source)
);

CREATE INDEX idx_weight_entries_user_id ON weight_entries(user_id);

-- =============================================
-- STEPS ENTRIES (manual or synced from Terra)
-- =============================================
CREATE TABLE steps_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  entry_date DATE NOT NULL,
  steps INTEGER NOT NULL,
  source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'terra')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, entry_date, source)
);

CREATE INDEX idx_steps_entries_user_id ON steps_entries(user_id);

-- =============================================
-- SLEEP ENTRIES (manual or synced from Terra)
-- =============================================
CREATE TABLE sleep_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  entry_date DATE NOT NULL,
  sleep_minutes INTEGER NOT NULL,
  source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'terra')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, entry_date, source)
);

CREATE INDEX idx_sleep_entries_user_id ON sleep_entries(user_id);

-- =============================================
-- ROW LEVEL SECURITY
-- =============================================
ALTER TABLE photo_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE weight_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE steps_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE sleep_entries ENABLE ROW LEVEL SECURITY;

-- Photo sessions: users can only access their own via program
CREATE POLICY "Users can manage own photo sessions" ON photo_sessions
  FOR ALL USING (
    program_id IN (
      SELECT p.id FROM programs p
      JOIN users u ON p.user_id = u.id
      WHERE u.clerk_id = auth.jwt()->>'sub'
    )
  );

-- Photos: cascade from photo_sessions
CREATE POLICY "Users can manage own photos" ON photos
  FOR ALL USING (
    session_id IN (
      SELECT ps.id FROM photo_sessions ps
      JOIN programs p ON ps.program_id = p.id
      JOIN users u ON p.user_id = u.id
      WHERE u.clerk_id = auth.jwt()->>'sub'
    )
  );

-- Integrations: users can only access their own
CREATE POLICY "Users can manage own integrations" ON integrations
  FOR ALL USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt()->>'sub'));

-- Weight entries: users can only access their own
CREATE POLICY "Users can manage own weight entries" ON weight_entries
  FOR ALL USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt()->>'sub'));

-- Steps entries: users can only access their own
CREATE POLICY "Users can manage own steps entries" ON steps_entries
  FOR ALL USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt()->>'sub'));

-- Sleep entries: users can only access their own
CREATE POLICY "Users can manage own sleep entries" ON sleep_entries
  FOR ALL USING (user_id IN (SELECT id FROM users WHERE clerk_id = auth.jwt()->>'sub'));
