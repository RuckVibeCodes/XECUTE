'use server';

import { auth } from '@clerk/nextjs/server';
import { createServerClient } from '@/lib/db/supabase';
import { Streak } from '@/lib/types';
import { differenceInDays, parseISO, format, subDays } from 'date-fns';

const QUALIFYING_SCORE = 80;

// =============================================
// GET STREAK
// =============================================

export async function getStreak(): Promise<Streak | null> {
  const { userId } = await auth();
  if (!userId) return null;

  const supabase = createServerClient();

  // Get user
  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) return null;

  // Get or create streak
  const { data: streak, error } = await supabase
    .from('streaks')
    .select('*')
    .eq('user_id', user.id)
    .single();

  if (error && error.code === 'PGRST116') {
    // No streak exists, create one
    const { data: newStreak, error: insertError } = await supabase
      .from('streaks')
      .insert({ user_id: user.id })
      .select()
      .single();

    if (insertError) {
      console.error('Error creating streak:', insertError);
      return null;
    }
    return newStreak;
  }

  if (error) {
    console.error('Error fetching streak:', error);
    return null;
  }

  return streak;
}

// =============================================
// UPDATE STREAK
// =============================================

export async function updateStreak(
  internalUserId: string,
  checkinDate: string,
  score: number,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _timezone: string // Reserved for future timezone-aware streak logic
): Promise<Streak | null> {
  const supabase = createServerClient();

  // Get or create streak record
  const { data: existingStreak, error } = await supabase
    .from('streaks')
    .select('*')
    .eq('user_id', internalUserId)
    .single();

  let streak: Streak;

  if (error && error.code === 'PGRST116') {
    // Create new streak
    const { data: newStreak, error: insertError } = await supabase
      .from('streaks')
      .insert({ user_id: internalUserId })
      .select()
      .single();

    if (insertError || !newStreak) {
      console.error('Error creating streak:', insertError);
      return null;
    }
    streak = newStreak;
  } else if (error) {
    console.error('Error fetching streak:', error);
    return null;
  } else if (!existingStreak) {
    return null;
  } else {
    streak = existingStreak;
  }

  const today = checkinDate;
  const lastQualifyingDate = streak.last_qualifying_date;

  // If score doesn't qualify, check if streak should be broken
  if (score < QUALIFYING_SCORE) {
    // Don't break streak on same day - user might still hit 80%
    if (lastQualifyingDate === today) {
      return streak;
    }

    // If yesterday was qualifying, streak is still valid (they might complete today later)
    const yesterday = format(subDays(parseISO(today), 1), 'yyyy-MM-dd');
    if (lastQualifyingDate === yesterday) {
      return streak;
    }

    // Check if we should use a streak saver
    if (lastQualifyingDate) {
      const daysSinceLastQualifying = differenceInDays(
        parseISO(today),
        parseISO(lastQualifyingDate)
      );

      // If gap is 2 days (missed 1 day), consider using a saver
      if (daysSinceLastQualifying === 2 && streak.streak_savers_available > 0) {
        // Don't auto-use saver - let it be used when they next qualify
        return streak;
      }

      // Streak is broken if gap is too large and no savers
      if (daysSinceLastQualifying > 2) {
        const { data: updatedStreak } = await supabase
          .from('streaks')
          .update({
            current_streak: 0,
            streak_start_date: null,
          })
          .eq('id', streak.id)
          .select()
          .single();

        return updatedStreak || streak;
      }
    }

    return streak;
  }

  // Score qualifies (>= 80%)
  let newStreak = streak.current_streak;
  let streakStartDate = streak.streak_start_date;
  let saversAvailable = streak.streak_savers_available;
  let lastSaverUsedDate = streak.last_saver_used_date;

  if (!lastQualifyingDate) {
    // First qualifying day ever
    newStreak = 1;
    streakStartDate = today;
  } else if (lastQualifyingDate === today) {
    // Already logged qualifying score today, no change
    return streak;
  } else {
    const daysSinceLastQualifying = differenceInDays(
      parseISO(today),
      parseISO(lastQualifyingDate)
    );

    if (daysSinceLastQualifying === 1) {
      // Consecutive day - increment streak
      newStreak = streak.current_streak + 1;
    } else if (daysSinceLastQualifying === 2 && saversAvailable > 0) {
      // Missed 1 day but have a saver - use it and continue streak
      newStreak = streak.current_streak + 1; // +1 for the missed day
      saversAvailable -= 1;
      lastSaverUsedDate = today;
    } else {
      // Gap too large, start new streak
      newStreak = 1;
      streakStartDate = today;
    }
  }

  // Update best streak if needed
  const bestStreak = Math.max(streak.best_streak, newStreak);

  const { data: updatedStreak, error: updateError } = await supabase
    .from('streaks')
    .update({
      current_streak: newStreak,
      best_streak: bestStreak,
      last_qualifying_date: today,
      streak_start_date: streakStartDate,
      streak_savers_available: saversAvailable,
      last_saver_used_date: lastSaverUsedDate,
    })
    .eq('id', streak.id)
    .select()
    .single();

  if (updateError) {
    console.error('Error updating streak:', updateError);
    return streak;
  }

  return updatedStreak;
}

// =============================================
// RESET STREAK SAVERS (Monthly refresh)
// =============================================

export async function refreshStreakSavers(): Promise<boolean> {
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
    .from('streaks')
    .update({ streak_savers_available: 1 })
    .eq('user_id', user.id);

  return !error;
}

// =============================================
// CHECK MILESTONE (utility - not a server action)
// =============================================

// Note: This is a pure function used by client components
// It's defined here but re-exported from types.ts as STREAK_MILESTONES
// to avoid server action restrictions
