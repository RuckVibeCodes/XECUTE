'use server';

import { auth } from '@clerk/nextjs/server';
import { createServerClient } from '@/lib/db/supabase';
import { PartnerInvite, PartnerView, NudgeType, VisibilityLevel } from '@/lib/types';
import { revalidatePath } from 'next/cache';
import { format, subDays } from 'date-fns';
import { toZonedTime } from 'date-fns-tz';

// =============================================
// GENERATE INVITE CODE
// =============================================

function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// =============================================
// GET USER'S PARTNER INVITES
// =============================================

export async function getPartnerInvites(): Promise<PartnerInvite[]> {
  const { userId } = await auth();
  if (!userId) return [];

  const supabase = createServerClient();

  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) return [];

  const { data: invites, error } = await supabase
    .from('partner_invites')
    .select('*')
    .eq('user_id', user.id)
    .neq('status', 'revoked')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching partner invites:', error);
    return [];
  }

  return invites || [];
}

// =============================================
// CREATE PARTNER INVITE
// =============================================

export async function createPartnerInvite(
  partnerName?: string,
  partnerEmail?: string,
  visibilityLevel: VisibilityLevel = 'score_only'
): Promise<PartnerInvite | null> {
  const { userId } = await auth();
  if (!userId) return null;

  const supabase = createServerClient();

  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) return null;

  // Generate unique invite code
  let inviteCode = generateInviteCode();
  let attempts = 0;

  // Ensure uniqueness
  while (attempts < 5) {
    const { data: existing } = await supabase
      .from('partner_invites')
      .select('id')
      .eq('invite_code', inviteCode)
      .single();

    if (!existing) break;
    inviteCode = generateInviteCode();
    attempts++;
  }

  const { data: invite, error } = await supabase
    .from('partner_invites')
    .insert({
      user_id: user.id,
      invite_code: inviteCode,
      partner_name: partnerName || null,
      partner_email: partnerEmail || null,
      visibility_level: visibilityLevel,
      status: 'pending',
    })
    .select()
    .single();

  if (error) {
    console.error('Error creating partner invite:', error);
    return null;
  }

  revalidatePath('/settings');
  return invite;
}

// =============================================
// REVOKE PARTNER INVITE
// =============================================

export async function revokePartnerInvite(inviteId: string): Promise<boolean> {
  const { userId } = await auth();
  if (!userId) return false;

  const supabase = createServerClient();

  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) return false;

  const { error } = await supabase
    .from('partner_invites')
    .update({ status: 'revoked' })
    .eq('id', inviteId)
    .eq('user_id', user.id);

  if (error) {
    console.error('Error revoking partner invite:', error);
    return false;
  }

  revalidatePath('/settings');
  return true;
}

// =============================================
// GET PARTNER VIEW (PUBLIC - NO AUTH)
// =============================================

export async function getPartnerView(inviteCode: string): Promise<PartnerView | null> {
  const supabase = createServerClient();

  // Get invite and user info
  const { data: invite, error: inviteError } = await supabase
    .from('partner_invites')
    .select(`
      *,
      user:users(id, email, timezone)
    `)
    .eq('invite_code', inviteCode.toUpperCase())
    .eq('status', 'active')
    .single();

  if (inviteError || !invite) {
    // Check if pending - activate it
    const { data: pendingInvite } = await supabase
      .from('partner_invites')
      .select(`
        *,
        user:users(id, email, timezone)
      `)
      .eq('invite_code', inviteCode.toUpperCase())
      .eq('status', 'pending')
      .single();

    if (pendingInvite) {
      // Activate the invite
      await supabase
        .from('partner_invites')
        .update({
          status: 'active',
          accepted_at: new Date().toISOString()
        })
        .eq('id', pendingInvite.id);

      return buildPartnerView(pendingInvite, supabase);
    }

    return null;
  }

  return buildPartnerView(invite, supabase);
}

async function buildPartnerView(
  invite: PartnerInvite & { user: { id: string; email: string; timezone: string } },
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any
): Promise<PartnerView | null> {
  const user = invite.user;
  if (!user) return null;

  // Get today's date in user's timezone
  const now = new Date();
  const zonedNow = toZonedTime(now, user.timezone);
  const today = format(zonedNow, 'yyyy-MM-dd');

  // Get user's active program
  const { data: program } = await supabase
    .from('programs')
    .select('id')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .single();

  if (!program) return null;

  // Get today's checkin
  const { data: todayCheckin } = await supabase
    .from('daily_checkins')
    .select('daily_score')
    .eq('program_id', program.id)
    .eq('checkin_date', today)
    .single();

  // Get streak
  const { data: streak } = await supabase
    .from('streaks')
    .select('current_streak')
    .eq('user_id', user.id)
    .single();

  // Get last 7 days of scores
  const weeklyScores: { date: string; score: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const date = format(subDays(zonedNow, i), 'yyyy-MM-dd');
    const { data: checkin } = await supabase
      .from('daily_checkins')
      .select('daily_score')
      .eq('program_id', program.id)
      .eq('checkin_date', date)
      .single();

    weeklyScores.push({
      date,
      score: checkin?.daily_score || 0,
    });
  }

  // Extract name from email
  const userName = user.email.split('@')[0];

  return {
    userName,
    todayScore: todayCheckin?.daily_score ?? null,
    currentStreak: streak?.current_streak || 0,
    weeklyScores,
    lastUpdated: now.toISOString(),
  };
}

// =============================================
// SEND PARTNER NUDGE (PUBLIC - NO AUTH)
// =============================================

export async function sendPartnerNudge(
  inviteCode: string,
  nudgeType: NudgeType,
  message?: string
): Promise<boolean> {
  const supabase = createServerClient();

  // Get invite
  const { data: invite } = await supabase
    .from('partner_invites')
    .select('id')
    .eq('invite_code', inviteCode.toUpperCase())
    .eq('status', 'active')
    .single();

  if (!invite) return false;

  const { error } = await supabase
    .from('partner_nudges')
    .insert({
      invite_id: invite.id,
      nudge_type: nudgeType,
      message: message || null,
    });

  if (error) {
    console.error('Error sending nudge:', error);
    return false;
  }

  // TODO: Send push notification to user
  // This would integrate with a push notification service

  return true;
}

// =============================================
// GET RECENT NUDGES
// =============================================

export async function getRecentNudges(limit: number = 10): Promise<{
  nudgeType: NudgeType;
  message: string | null;
  sentAt: string;
  partnerName: string | null;
}[]> {
  const { userId } = await auth();
  if (!userId) return [];

  const supabase = createServerClient();

  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) return [];

  const { data: nudges, error } = await supabase
    .from('partner_nudges')
    .select(`
      nudge_type,
      message,
      sent_at,
      invite:partner_invites(partner_name)
    `)
    .eq('invite.user_id', user.id)
    .order('sent_at', { ascending: false })
    .limit(limit);

  if (error) {
    console.error('Error fetching nudges:', error);
    return [];
  }

  return (nudges || []).map((n) => {
    // Supabase returns joined relations as arrays or objects depending on query
    const invite = n.invite as unknown as { partner_name: string | null } | null;
    return {
      nudgeType: n.nudge_type as NudgeType,
      message: n.message,
      sentAt: n.sent_at,
      partnerName: invite?.partner_name || null,
    };
  });
}
