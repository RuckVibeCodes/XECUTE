'use server';

import { auth } from '@clerk/nextjs/server';
import { createServerClient } from '@/lib/db/supabase';
import { DailyCheckin, BnnDefinition, DailyCheckinWithItems } from '@/lib/types';
import { revalidatePath } from 'next/cache';
import { format, subDays } from 'date-fns';
import { toZonedTime } from 'date-fns-tz';
import { updateStreak } from './streaks';

// Helper to get today's date in user's timezone
function getTodayInTimezone(timezone: string): string {
  const now = new Date();
  const zonedDate = toZonedTime(now, timezone);
  return format(zonedDate, 'yyyy-MM-dd');
}

// Helper to check if a time is after cutoff
function isAfterCutoff(
  cutoffTime: string | null,
  timezone: string
): boolean {
  if (!cutoffTime) return false;

  const now = new Date();
  const zonedNow = toZonedTime(now, timezone);
  const [hours, minutes] = cutoffTime.split(':').map(Number);

  const cutoff = new Date(zonedNow);
  cutoff.setHours(hours, minutes, 0, 0);

  return zonedNow > cutoff;
}

export async function getOrCreateCheckin(
  date?: string
): Promise<DailyCheckinWithItems | null> {
  const { userId } = await auth();
  if (!userId) return null;

  const supabase = createServerClient();

  // Get user and their program
  const { data: user } = await supabase
    .from('users')
    .select('id, timezone')
    .eq('clerk_id', userId)
    .single();

  if (!user) return null;

  const checkinDate = date || getTodayInTimezone(user.timezone);

  const { data: program } = await supabase
    .from('programs')
    .select('id')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .single();

  if (!program) return null;

  // Try to get existing checkin
  let { data: checkin } = await supabase
    .from('daily_checkins')
    .select('*')
    .eq('program_id', program.id)
    .eq('checkin_date', checkinDate)
    .single();

  // Create if doesn't exist
  if (!checkin) {
    const { data: newCheckin, error: checkinError } = await supabase
      .from('daily_checkins')
      .insert({
        program_id: program.id,
        checkin_date: checkinDate,
        daily_score: 0,
      })
      .select()
      .single();

    if (checkinError) {
      console.error('Error creating checkin:', checkinError);
      return null;
    }

    checkin = newCheckin;

    // Create checkin items for each BNN
    const { data: bnns } = await supabase
      .from('bnn_definitions')
      .select('id')
      .eq('program_id', program.id);

    if (bnns && bnns.length > 0) {
      const itemInserts = bnns.map((bnn) => ({
        checkin_id: checkin!.id,
        bnn_definition_id: bnn.id,
        completed: false,
        was_late: false,
      }));

      await supabase.from('checkin_items').insert(itemInserts);
    }
  }

  // Get checkin items with BNN definitions
  const { data: items } = await supabase
    .from('checkin_items')
    .select(`
      *,
      bnn:bnn_definitions(*)
    `)
    .eq('checkin_id', checkin.id);

  return {
    ...checkin,
    items: items || [],
  } as DailyCheckinWithItems;
}

export async function updateCheckinItem(
  itemId: string,
  completed: boolean,
  forceComplete: boolean = false // For late completions after user confirms
): Promise<{ success: boolean; wasLate: boolean }> {
  const { userId } = await auth();
  if (!userId) return { success: false, wasLate: false };

  const supabase = createServerClient();

  // Get user timezone
  const { data: user } = await supabase
    .from('users')
    .select('timezone')
    .eq('clerk_id', userId)
    .single();

  if (!user) return { success: false, wasLate: false };

  // Get the BNN definition to check time constraint
  const { data: item } = await supabase
    .from('checkin_items')
    .select(`
      *,
      bnn:bnn_definitions(*)
    `)
    .eq('id', itemId)
    .single();

  if (!item) return { success: false, wasLate: false };

  const bnn = item.bnn as BnnDefinition;
  const wasLate = completed && isAfterCutoff(bnn.must_complete_before, user.timezone);

  // If late and not force-completing, return to show warning
  if (wasLate && !forceComplete && completed) {
    return { success: false, wasLate: true };
  }

  // Update the item
  const { error } = await supabase
    .from('checkin_items')
    .update({
      completed,
      completed_at: completed ? new Date().toISOString() : null,
      was_late: completed ? wasLate : false,
    })
    .eq('id', itemId);

  if (error) {
    console.error('Error updating checkin item:', error);
    return { success: false, wasLate: false };
  }

  // Recalculate daily score
  await recalculateDailyScore(item.checkin_id);

  revalidatePath('/today');
  return { success: true, wasLate };
}

async function recalculateDailyScore(checkinId: string): Promise<void> {
  const supabase = createServerClient();

  // Get all items for this checkin with their points
  const { data: items } = await supabase
    .from('checkin_items')
    .select(`
      completed,
      bnn:bnn_definitions(points)
    `)
    .eq('checkin_id', checkinId);

  if (!items) return;

  const totalPoints = items.reduce((sum, item) => {
    const bnn = item.bnn as unknown as { points: number } | null;
    return sum + (bnn?.points || 0);
  }, 0);

  const earnedPoints = items
    .filter((item) => item.completed)
    .reduce((sum, item) => {
      const bnn = item.bnn as unknown as { points: number } | null;
      return sum + (bnn?.points || 0);
    }, 0);

  const score = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0;

  await supabase
    .from('daily_checkins')
    .update({ daily_score: score })
    .eq('id', checkinId);

  // Update streak based on new score
  const { data: checkin } = await supabase
    .from('daily_checkins')
    .select(`
      checkin_date,
      program:programs(user_id, users(id, timezone))
    `)
    .eq('id', checkinId)
    .single();

  if (checkin) {
    const program = checkin.program as unknown as {
      user_id: string;
      users: { id: string; timezone: string };
    };
    if (program?.users) {
      await updateStreak(
        program.users.id,
        checkin.checkin_date,
        score,
        program.users.timezone
      );
    }
  }
}

export async function updateCheckinNote(
  checkinId: string,
  note: string
): Promise<boolean> {
  const { userId } = await auth();
  if (!userId) return false;

  const supabase = createServerClient();

  const { error } = await supabase
    .from('daily_checkins')
    .update({ note: note || null })
    .eq('id', checkinId);

  if (error) {
    console.error('Error updating note:', error);
    return false;
  }

  revalidatePath('/today');
  return true;
}

export async function updateWaterIntake(
  checkinId: string,
  ounces: number
): Promise<boolean> {
  const { userId } = await auth();
  if (!userId) return false;

  const supabase = createServerClient();

  const { error } = await supabase
    .from('daily_checkins')
    .update({ water_oz: ounces })
    .eq('id', checkinId);

  if (error) {
    console.error('Error updating water intake:', error);
    return false;
  }

  revalidatePath('/today');
  return true;
}

export async function getWeekCheckins(
  endDate?: string
): Promise<DailyCheckin[]> {
  const { userId } = await auth();
  if (!userId) return [];

  const supabase = createServerClient();

  // Get user and their program
  const { data: user } = await supabase
    .from('users')
    .select('id, timezone')
    .eq('clerk_id', userId)
    .single();

  if (!user) return [];

  const { data: program } = await supabase
    .from('programs')
    .select('id')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .single();

  if (!program) return [];

  const end = endDate || getTodayInTimezone(user.timezone);
  const start = format(subDays(new Date(end), 6), 'yyyy-MM-dd');

  const { data: checkins } = await supabase
    .from('daily_checkins')
    .select('*')
    .eq('program_id', program.id)
    .gte('checkin_date', start)
    .lte('checkin_date', end)
    .order('checkin_date');

  return (checkins || []) as DailyCheckin[];
}
