-- =============================================
-- PUSH NOTIFICATIONS
-- =============================================

-- Push subscriptions (stores browser push subscription info)
CREATE TABLE xecute.push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES xecute.users(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL,
  p256dh TEXT NOT NULL,  -- Public key
  auth TEXT NOT NULL,    -- Auth secret
  user_agent TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, endpoint)
);

-- Notification preferences per user
CREATE TABLE xecute.notification_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES xecute.users(id) ON DELETE CASCADE UNIQUE,

  -- Reminder settings
  workout_reminder_enabled BOOLEAN DEFAULT true,
  workout_reminder_time TIME DEFAULT '06:00',

  -- Celebration notifications
  pr_celebration_enabled BOOLEAN DEFAULT true,
  streak_milestone_enabled BOOLEAN DEFAULT true,
  weekly_summary_enabled BOOLEAN DEFAULT true,

  -- Quiet hours
  quiet_hours_enabled BOOLEAN DEFAULT false,
  quiet_hours_start TIME DEFAULT '22:00',
  quiet_hours_end TIME DEFAULT '07:00',

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Notification log (for debugging and analytics)
CREATE TABLE xecute.notification_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES xecute.users(id) ON DELETE CASCADE,
  notification_type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT,
  url TEXT,
  sent_at TIMESTAMPTZ DEFAULT NOW(),
  delivered BOOLEAN DEFAULT false,
  clicked BOOLEAN DEFAULT false,
  error TEXT
);

-- Create indexes
CREATE INDEX idx_push_subscriptions_user ON xecute.push_subscriptions(user_id);
CREATE INDEX idx_push_subscriptions_active ON xecute.push_subscriptions(is_active) WHERE is_active = true;
CREATE INDEX idx_notification_log_user ON xecute.notification_log(user_id);
CREATE INDEX idx_notification_log_sent ON xecute.notification_log(sent_at);

-- RLS policies
ALTER TABLE xecute.push_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE xecute.notification_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE xecute.notification_log ENABLE ROW LEVEL SECURITY;

-- Users can only see/manage their own subscriptions
CREATE POLICY "Users can view own push subscriptions" ON xecute.push_subscriptions
  FOR SELECT USING (user_id IN (SELECT id FROM xecute.users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can insert own push subscriptions" ON xecute.push_subscriptions
  FOR INSERT WITH CHECK (user_id IN (SELECT id FROM xecute.users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can update own push subscriptions" ON xecute.push_subscriptions
  FOR UPDATE USING (user_id IN (SELECT id FROM xecute.users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can delete own push subscriptions" ON xecute.push_subscriptions
  FOR DELETE USING (user_id IN (SELECT id FROM xecute.users WHERE clerk_id = auth.jwt() ->> 'sub'));

-- Same for notification preferences
CREATE POLICY "Users can view own notification preferences" ON xecute.notification_preferences
  FOR SELECT USING (user_id IN (SELECT id FROM xecute.users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can insert own notification preferences" ON xecute.notification_preferences
  FOR INSERT WITH CHECK (user_id IN (SELECT id FROM xecute.users WHERE clerk_id = auth.jwt() ->> 'sub'));

CREATE POLICY "Users can update own notification preferences" ON xecute.notification_preferences
  FOR UPDATE USING (user_id IN (SELECT id FROM xecute.users WHERE clerk_id = auth.jwt() ->> 'sub'));

-- Notification log - users can only view their own
CREATE POLICY "Users can view own notification log" ON xecute.notification_log
  FOR SELECT USING (user_id IN (SELECT id FROM xecute.users WHERE clerk_id = auth.jwt() ->> 'sub'));
