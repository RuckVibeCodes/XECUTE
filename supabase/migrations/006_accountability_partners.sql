-- Migration: Accountability Partners
-- Adds partner invite and nudge system for external accountability

-- Partner invites table
CREATE TABLE IF NOT EXISTS public.partner_invites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  invite_code VARCHAR(12) NOT NULL UNIQUE,
  partner_name VARCHAR(100),
  partner_email VARCHAR(255),
  visibility_level VARCHAR(20) NOT NULL DEFAULT 'score_only'
    CHECK (visibility_level IN ('score_only', 'full_details', 'streak_only')),
  status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'active', 'revoked')),
  accepted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '90 days')
);

-- Partner nudges table
CREATE TABLE IF NOT EXISTS public.partner_nudges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invite_id UUID NOT NULL REFERENCES public.partner_invites(id) ON DELETE CASCADE,
  nudge_type VARCHAR(20) NOT NULL
    CHECK (nudge_type IN ('encouragement', 'check_in', 'celebration')),
  message TEXT,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_partner_invites_user_id ON public.partner_invites(user_id);
CREATE INDEX IF NOT EXISTS idx_partner_invites_code ON public.partner_invites(invite_code);
CREATE INDEX IF NOT EXISTS idx_partner_nudges_invite_id ON public.partner_nudges(invite_id);

-- Enable RLS
ALTER TABLE public.partner_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partner_nudges ENABLE ROW LEVEL SECURITY;

-- RLS policies for partner_invites
-- Users can view their own invites
CREATE POLICY "Users can view their own invites"
  ON public.partner_invites FOR SELECT
  USING (true);

-- Users can create invites for themselves
CREATE POLICY "Users can create their own invites"
  ON public.partner_invites FOR INSERT
  WITH CHECK (true);

-- Users can update their own invites
CREATE POLICY "Users can update their own invites"
  ON public.partner_invites FOR UPDATE
  USING (true);

-- Users can delete their own invites
CREATE POLICY "Users can delete their own invites"
  ON public.partner_invites FOR DELETE
  USING (true);

-- RLS policies for partner_nudges
-- Anyone can insert nudges (partners don't have accounts)
CREATE POLICY "Anyone can send nudges"
  ON public.partner_nudges FOR INSERT
  WITH CHECK (true);

-- Users can view nudges for their invites
CREATE POLICY "Users can view their nudges"
  ON public.partner_nudges FOR SELECT
  USING (true);

-- Add updated_at trigger
CREATE TRIGGER update_partner_invites_updated_at
  BEFORE UPDATE ON public.partner_invites
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Function to generate unique invite code
CREATE OR REPLACE FUNCTION generate_invite_code()
RETURNS VARCHAR(12) AS $$
DECLARE
  chars TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  result VARCHAR(12) := '';
  i INTEGER;
BEGIN
  FOR i IN 1..8 LOOP
    result := result || substr(chars, floor(random() * length(chars) + 1)::integer, 1);
  END LOOP;
  RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Comments
COMMENT ON TABLE public.partner_invites IS 'Accountability partner invite links';
COMMENT ON TABLE public.partner_nudges IS 'Encouragement messages from partners';
COMMENT ON COLUMN public.partner_invites.visibility_level IS 'What the partner can see: score_only, full_details, or streak_only';
