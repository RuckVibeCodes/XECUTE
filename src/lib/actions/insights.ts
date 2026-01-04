'use server';

import { auth } from '@clerk/nextjs/server';
import { createServerClient } from '@/lib/db/supabase';
import { WeeklySummary, ProgramTemplate, WeeklyGuidance } from '@/lib/types';
import { format, differenceInDays, addDays } from 'date-fns';
import { toZonedTime } from 'date-fns-tz';
import { parseLocalDate } from '@/lib/utils';

export async function getWeeklySummary(weekNumber?: number): Promise<WeeklySummary | null> {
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

  const { data: program } = await supabase
    .from('programs')
    .select('*, template_snapshot')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .single();

  if (!program) return null;

  // Calculate current week if not provided
  const now = new Date();
  const zonedNow = toZonedTime(now, user.timezone);
  const startDate = parseLocalDate(program.start_date);
  const daysSinceStart = differenceInDays(zonedNow, startDate);
  const currentWeek = weekNumber || Math.min(Math.max(Math.floor(daysSinceStart / 7) + 1, 1), 12);

  // Calculate week boundaries
  const weekStart = addDays(startDate, (currentWeek - 1) * 7);
  const weekEnd = addDays(weekStart, 6);

  const startStr = format(weekStart, 'yyyy-MM-dd');
  const endStr = format(weekEnd, 'yyyy-MM-dd');

  // Get checkins for this week
  const { data: checkins } = await supabase
    .from('daily_checkins')
    .select('*')
    .eq('program_id', program.id)
    .gte('checkin_date', startStr)
    .lte('checkin_date', endStr);

  // Get checkin items for workout and protein tracking
  const checkinIds = (checkins || []).map((c) => c.id);

  let workoutCount = 0;
  let proteinHitDays = 0;
  let lateWorkoutCount = 0;

  if (checkinIds.length > 0) {
    const { data: items } = await supabase
      .from('checkin_items')
      .select(`
        *,
        bnn:bnn_definitions(name)
      `)
      .in('checkin_id', checkinIds);

    if (items) {
      items.forEach((item) => {
        const bnn = item.bnn as { name: string };
        if (item.completed) {
          if (bnn?.name?.toLowerCase().includes('workout')) {
            workoutCount++;
            if (item.was_late) lateWorkoutCount++;
          }
          if (bnn?.name?.toLowerCase().includes('protein')) {
            proteinHitDays++;
          }
        }
      });
    }
  }

  const scores = (checkins || []).map((c) => c.daily_score);
  const averageScore = scores.length > 0
    ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
    : 0;

  const executionPercentage = averageScore;

  return {
    week_number: currentWeek,
    start_date: startStr,
    end_date: endStr,
    execution_percentage: executionPercentage,
    workout_count: workoutCount,
    protein_hit_days: proteinHitDays,
    late_workout_count: lateWorkoutCount,
    average_score: averageScore,
    days_completed: (checkins || []).length,
  };
}

export async function getCoachingMessage(): Promise<{
  title: string;
  message: string;
  weekNumber: number;
} | null> {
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

  const { data: program } = await supabase
    .from('programs')
    .select('*, template_snapshot')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .single();

  if (!program) return null;

  const template = program.template_snapshot as ProgramTemplate;

  // Calculate current week
  const now = new Date();
  const zonedNow = toZonedTime(now, user.timezone);
  const startDate = parseLocalDate(program.start_date);
  const daysSinceStart = differenceInDays(zonedNow, startDate);
  const weekNumber = Math.min(Math.max(Math.floor(daysSinceStart / 7) + 1, 1), 12);

  // Check if yesterday was missed
  const yesterday = format(addDays(zonedNow, -1), 'yyyy-MM-dd');
  const { data: yesterdayCheckin } = await supabase
    .from('daily_checkins')
    .select('daily_score')
    .eq('program_id', program.id)
    .eq('checkin_date', yesterday)
    .single();

  const missedYesterday = !yesterdayCheckin || yesterdayCheckin.daily_score < 50;

  const guidance = template.weeklyGuidance[weekNumber] as WeeklyGuidance;

  if (!guidance) {
    return {
      title: `Week ${weekNumber}`,
      message: 'Keep executing. You know what to do.',
      weekNumber,
    };
  }

  return {
    title: guidance.title,
    message: missedYesterday ? guidance.missedYesterday : guidance.message,
    weekNumber,
  };
}
