'use server';

import { auth } from '@clerk/nextjs/server';
import { revalidatePath } from 'next/cache';
import { createServerClient } from '@/lib/db/supabase';
import { ProgressStats } from '@/lib/types';
import { format, subDays, parseISO } from 'date-fns';

// =============================================
// LOG MEASUREMENT (weight + waist)
// =============================================

export async function logMeasurement(
  weight: number | null,
  waist: number | null,
  date?: string
): Promise<boolean> {
  const { userId } = await auth();
  if (!userId) return false;

  const supabase = createServerClient();

  // Get internal user ID
  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) return false;

  const measurementDate = date || format(new Date(), 'yyyy-MM-dd');

  // Log weight if provided
  if (weight !== null) {
    const { error: weightError } = await supabase
      .from('weight_entries')
      .upsert(
        {
          user_id: user.id,
          entry_date: measurementDate,
          weight_lbs: weight,
          source: 'manual',
        },
        { onConflict: 'user_id,entry_date,source' }
      );

    if (weightError) {
      console.error('Error logging weight:', weightError);
      return false;
    }

    // Also update user's current weight
    await supabase
      .from('users')
      .update({ current_weight_lbs: weight })
      .eq('id', user.id);
  }

  // Log waist if provided
  if (waist !== null) {
    const { error: waistError } = await supabase
      .from('body_measurements')
      .upsert(
        {
          user_id: user.id,
          measurement_date: measurementDate,
          waist_inches: waist,
          source: 'manual',
        },
        { onConflict: 'user_id,measurement_date' }
      );

    if (waistError) {
      console.error('Error logging waist:', waistError);
      return false;
    }
  }

  revalidatePath('/proof');
  return true;
}

// =============================================
// GET PROGRESS STATS
// =============================================

export async function getProgressStats(): Promise<ProgressStats | null> {
  const { userId } = await auth();
  if (!userId) return null;

  const supabase = createServerClient();

  // Get internal user ID and starting weight
  const { data: user } = await supabase
    .from('users')
    .select('id, current_weight_lbs')
    .eq('clerk_id', userId)
    .single();

  if (!user) return null;

  // Get weight entries (last 60 days)
  const sixtyDaysAgo = format(subDays(new Date(), 60), 'yyyy-MM-dd');
  const { data: weightEntries } = await supabase
    .from('weight_entries')
    .select('entry_date, weight_lbs')
    .eq('user_id', user.id)
    .gte('entry_date', sixtyDaysAgo)
    .order('entry_date', { ascending: true });

  // Get waist entries (last 60 days)
  const { data: waistEntries } = await supabase
    .from('body_measurements')
    .select('measurement_date, waist_inches')
    .eq('user_id', user.id)
    .gte('measurement_date', sixtyDaysAgo)
    .order('measurement_date', { ascending: true });

  // Get first/oldest entries for comparison
  const { data: firstWeight } = await supabase
    .from('weight_entries')
    .select('weight_lbs')
    .eq('user_id', user.id)
    .order('entry_date', { ascending: true })
    .limit(1)
    .single();

  const { data: firstWaist } = await supabase
    .from('body_measurements')
    .select('waist_inches')
    .eq('user_id', user.id)
    .order('measurement_date', { ascending: true })
    .limit(1)
    .single();

  // Calculate stats
  const recentWeights = (weightEntries || []).map((e) => ({
    date: e.entry_date,
    weight: Number(e.weight_lbs),
  }));

  const recentWaists = (waistEntries || [])
    .filter((e) => e.waist_inches !== null)
    .map((e) => ({
      date: e.measurement_date,
      waist: Number(e.waist_inches),
    }));

  const startWeight = firstWeight?.weight_lbs
    ? Number(firstWeight.weight_lbs)
    : null;
  const currentWeight =
    recentWeights.length > 0
      ? recentWeights[recentWeights.length - 1].weight
      : null;
  const weightChange =
    startWeight !== null && currentWeight !== null
      ? currentWeight - startWeight
      : null;

  const startWaist = firstWaist?.waist_inches
    ? Number(firstWaist.waist_inches)
    : null;
  const currentWaist =
    recentWaists.length > 0
      ? recentWaists[recentWaists.length - 1].waist
      : null;
  const waistChange =
    startWaist !== null && currentWaist !== null
      ? currentWaist - startWaist
      : null;

  // Calculate weekly weight change (last 7 days vs previous 7 days)
  let weeklyWeightChange: number | null = null;
  if (recentWeights.length >= 2) {
    const now = new Date();
    const sevenDaysAgo = subDays(now, 7);
    const fourteenDaysAgo = subDays(now, 14);

    const thisWeekWeights = recentWeights.filter(
      (w) => parseISO(w.date) >= sevenDaysAgo
    );
    const lastWeekWeights = recentWeights.filter(
      (w) => parseISO(w.date) >= fourteenDaysAgo && parseISO(w.date) < sevenDaysAgo
    );

    if (thisWeekWeights.length > 0 && lastWeekWeights.length > 0) {
      const thisWeekAvg =
        thisWeekWeights.reduce((sum, w) => sum + w.weight, 0) /
        thisWeekWeights.length;
      const lastWeekAvg =
        lastWeekWeights.reduce((sum, w) => sum + w.weight, 0) /
        lastWeekWeights.length;
      weeklyWeightChange = thisWeekAvg - lastWeekAvg;
    }
  }

  return {
    startWeight,
    currentWeight,
    weightChange,
    startWaist,
    currentWaist,
    waistChange,
    weeklyWeightChange,
    recentWeights,
    recentWaists,
  };
}

// =============================================
// GET MEASUREMENTS FOR DATE
// =============================================

export async function getMeasurementsForDate(
  date: string
): Promise<{ weight: number | null; waist: number | null }> {
  const { userId } = await auth();
  if (!userId) return { weight: null, waist: null };

  const supabase = createServerClient();

  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) return { weight: null, waist: null };

  const [weightResult, waistResult] = await Promise.all([
    supabase
      .from('weight_entries')
      .select('weight_lbs')
      .eq('user_id', user.id)
      .eq('entry_date', date)
      .eq('source', 'manual')
      .single(),
    supabase
      .from('body_measurements')
      .select('waist_inches')
      .eq('user_id', user.id)
      .eq('measurement_date', date)
      .single(),
  ]);

  return {
    weight: weightResult.data?.weight_lbs
      ? Number(weightResult.data.weight_lbs)
      : null,
    waist: waistResult.data?.waist_inches
      ? Number(waistResult.data.waist_inches)
      : null,
  };
}

// =============================================
// GET MEASUREMENT FOR WEEK (for photo comparison)
// =============================================

export async function getMeasurementsForWeek(
  weekStartDate: string
): Promise<{ weight: number | null; waist: number | null }> {
  const { userId } = await auth();
  if (!userId) return { weight: null, waist: null };

  const supabase = createServerClient();

  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) return { weight: null, waist: null };

  const weekEnd = format(
    subDays(parseISO(weekStartDate), -6),
    'yyyy-MM-dd'
  );

  // Get closest weight entry to the week
  const { data: weightEntry } = await supabase
    .from('weight_entries')
    .select('weight_lbs')
    .eq('user_id', user.id)
    .gte('entry_date', weekStartDate)
    .lte('entry_date', weekEnd)
    .order('entry_date', { ascending: false })
    .limit(1)
    .single();

  // Get closest waist entry to the week
  const { data: waistEntry } = await supabase
    .from('body_measurements')
    .select('waist_inches')
    .eq('user_id', user.id)
    .gte('measurement_date', weekStartDate)
    .lte('measurement_date', weekEnd)
    .order('measurement_date', { ascending: false })
    .limit(1)
    .single();

  return {
    weight: weightEntry?.weight_lbs ? Number(weightEntry.weight_lbs) : null,
    waist: waistEntry?.waist_inches ? Number(waistEntry.waist_inches) : null,
  };
}
