'use server';

import { auth } from '@clerk/nextjs/server';
import { createServerClient } from '@/lib/db/supabase';
import { Program, BnnDefinition, ProgramStats, ProgramTemplate, GoalRate, DaySchedule } from '@/lib/types';
import { getTemplateById } from '@/lib/program-templates';
import { FAT_LOSS_PROGRAM_AGGRESSIVE_GUIDANCE } from '@/lib/program-templates/fat-loss-12-week';
import { calculateMacros, calculateAgeFromBirthdate } from '@/lib/macros';
import { revalidatePath } from 'next/cache';

type DayKey = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';

interface ProgramCustomization {
  macros?: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
  goalRate?: GoalRate;
  waterGoalOz?: number;
  schedule?: Record<DayKey, DaySchedule>;
}

export async function createProgram(
  templateId: string,
  startDate: string,
  customization?: ProgramCustomization
): Promise<Program | null> {
  console.log('[createProgram] Starting with template:', templateId, 'date:', startDate);

  const { userId } = await auth();
  if (!userId) {
    console.error('[createProgram] Not authenticated');
    return null;
  }

  const template = getTemplateById(templateId);
  if (!template) {
    console.error('[createProgram] Template not found:', templateId);
    return null;
  }

  const supabase = createServerClient();

  // Get user from clerk_id
  const { data: user } = await supabase
    .from('users')
    .select('*')
    .eq('clerk_id', userId)
    .single();

  if (!user) {
    console.error('[createProgram] User not found');
    return null;
  }

  console.log('[createProgram] User found:', user.id);

  // Check if user has ANY active programs and mark them all as completed
  const { data: existingPrograms } = await supabase
    .from('programs')
    .select('id, name')
    .eq('user_id', user.id)
    .eq('status', 'active');

  if (existingPrograms && existingPrograms.length > 0) {
    console.log('[createProgram] User has', existingPrograms.length, 'active program(s), marking all as completed');
    // Mark ALL existing active programs as completed before creating new one
    const { error: updateError } = await supabase
      .from('programs')
      .update({ status: 'completed', completed_at: new Date().toISOString() })
      .eq('user_id', user.id)
      .eq('status', 'active');

    if (updateError) {
      console.error('[createProgram] Error marking existing programs as completed:', updateError);
    } else {
      console.log('[createProgram] Marked all existing programs as completed');
    }
  }

  // Create customized template snapshot
  let templateSnapshot: ProgramTemplate = { ...template };

  // Apply custom macros if provided
  if (customization?.macros) {
    templateSnapshot = {
      ...templateSnapshot,
      macros: customization.macros,
    };
  }

  // Apply aggressive guidance if goal rate is aggressive
  if (customization?.goalRate === 'aggressive' && templateId === 'fat-loss-12-week') {
    templateSnapshot = {
      ...templateSnapshot,
      weeklyGuidance: FAT_LOSS_PROGRAM_AGGRESSIVE_GUIDANCE,
    };
  }

  // Apply custom schedule if provided
  if (customization?.schedule) {
    templateSnapshot = {
      ...templateSnapshot,
      schedule: customization.schedule,
    };
  }

  // Store water goal in snapshot for reference
  const waterGoalOz = customization?.waterGoalOz || user.water_goal_oz || 100;
  (templateSnapshot as ProgramTemplate & { waterGoalOz?: number }).waterGoalOz = waterGoalOz;

  // Update user profile with goal_rate and water_goal_oz if provided
  const userUpdates: Record<string, unknown> = {};
  if (customization?.goalRate) {
    userUpdates.goal_rate = customization.goalRate;
  }
  if (customization?.waterGoalOz) {
    userUpdates.water_goal_oz = customization.waterGoalOz;
  }
  if (Object.keys(userUpdates).length > 0) {
    await supabase
      .from('users')
      .update(userUpdates)
      .eq('clerk_id', userId);
  }

  // Create program with customized template snapshot
  const { data: program, error: programError } = await supabase
    .from('programs')
    .insert({
      user_id: user.id,
      template_id: templateId,
      template_snapshot: templateSnapshot,
      name: template.name,
      start_date: startDate,
      duration_weeks: template.duration_weeks,
      status: 'active',
      cycle_number: 1,
    })
    .select()
    .single();

  if (programError) {
    console.error('[createProgram] Error creating program:', programError);
    return null;
  }

  console.log('[createProgram] Program created successfully:', program.id);

  // Create BNN definitions from template
  const bnnInserts = templateSnapshot.bnns.map((bnn, index) => ({
    program_id: program.id,
    name: bnn.name,
    description: null,
    points: bnn.points,
    sort_order: index,
    is_primary: bnn.is_primary,
    must_complete_before: bnn.must_complete_before || null,
  }));

  const { error: bnnError } = await supabase
    .from('bnn_definitions')
    .insert(bnnInserts);

  if (bnnError) {
    console.error('[createProgram] Error creating BNN definitions:', bnnError);
    // Rollback program creation
    await supabase.from('programs').delete().eq('id', program.id);
    return null;
  }

  console.log('[createProgram] BNN definitions created successfully, returning program');
  revalidatePath('/');
  revalidatePath('/today');
  revalidatePath('/onboarding');
  revalidatePath('/onboarding/program');
  return program as Program;
}

export async function getActiveProgram(): Promise<Program | null> {
  const { userId } = await auth();
  if (!userId) return null;

  const supabase = createServerClient();

  // Get user ID from clerk_id
  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) return null;

  const { data: program } = await supabase
    .from('programs')
    .select('*')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .single();

  return program as Program | null;
}

export async function getProgramWithBnns(): Promise<{
  program: Program;
  bnns: BnnDefinition[];
} | null> {
  console.log('[getProgramWithBnns] Starting...');
  const { userId } = await auth();
  if (!userId) {
    console.log('[getProgramWithBnns] No userId from auth');
    return null;
  }

  const supabase = createServerClient();

  // Get user ID from clerk_id
  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) {
    console.log('[getProgramWithBnns] User not found for clerk_id:', userId);
    return null;
  }

  console.log('[getProgramWithBnns] User found:', user.id);

  // Get the most recent active program (in case there are duplicates)
  const { data: programs, error: programError } = await supabase
    .from('programs')
    .select('*')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(1);

  if (!programs || programs.length === 0) {
    console.log('[getProgramWithBnns] No active program found for user:', user.id, 'Error:', programError?.message);
    return null;
  }

  const program = programs[0];
  console.log('[getProgramWithBnns] Found active program:', program.id, program.name);

  const { data: bnns } = await supabase
    .from('bnn_definitions')
    .select('*')
    .eq('program_id', program.id)
    .order('sort_order');

  return {
    program: program as Program,
    bnns: (bnns || []) as BnnDefinition[],
  };
}

export async function updateProgramStatus(
  status: 'active' | 'paused' | 'completed'
): Promise<boolean> {
  const { userId } = await auth();
  if (!userId) return false;

  const supabase = createServerClient();

  // Get user's active program
  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) return false;

  const updateData: { status: string; completed_at?: string } = { status };
  if (status === 'completed') {
    updateData.completed_at = new Date().toISOString();
  }

  const { error } = await supabase
    .from('programs')
    .update(updateData)
    .eq('user_id', user.id)
    .eq('status', 'active');

  if (error) {
    console.error('Error updating program status:', error);
    return false;
  }

  revalidatePath('/');
  return true;
}

// =============================================
// UPDATE PROGRAM SETTINGS
// =============================================

export async function updateProgramSchedule(
  schedule: Record<DayKey, DaySchedule>
): Promise<boolean> {
  const { userId } = await auth();
  if (!userId) return false;

  const supabase = createServerClient();

  // Get user's active program
  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) return false;

  const { data: program } = await supabase
    .from('programs')
    .select('*')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .single();

  if (!program) return false;

  // Update the template_snapshot with new schedule
  const updatedSnapshot = {
    ...program.template_snapshot,
    schedule,
  };

  const { error } = await supabase
    .from('programs')
    .update({ template_snapshot: updatedSnapshot })
    .eq('id', program.id);

  if (error) {
    console.error('Error updating program schedule:', error);
    return false;
  }

  revalidatePath('/');
  revalidatePath('/settings');
  revalidatePath('/week');
  return true;
}

export async function updateProgramWaterGoal(
  waterGoalOz: number
): Promise<boolean> {
  const { userId } = await auth();
  if (!userId) return false;

  const supabase = createServerClient();

  // Get user's active program
  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) return false;

  const { data: program } = await supabase
    .from('programs')
    .select('*')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .single();

  if (!program) return false;

  // Update the template_snapshot with new water goal
  const updatedSnapshot = {
    ...program.template_snapshot,
    waterGoalOz,
  };

  const { error: programError } = await supabase
    .from('programs')
    .update({ template_snapshot: updatedSnapshot })
    .eq('id', program.id);

  // Also update user's water_goal_oz preference
  const { error: userError } = await supabase
    .from('users')
    .update({ water_goal_oz: waterGoalOz })
    .eq('id', user.id);

  if (programError || userError) {
    console.error('Error updating water goal:', programError || userError);
    return false;
  }

  revalidatePath('/');
  revalidatePath('/settings');
  revalidatePath('/today');
  return true;
}

export async function updateProgramStepGoal(
  stepGoal: number
): Promise<boolean> {
  const { userId } = await auth();
  if (!userId) return false;

  const supabase = createServerClient();

  // Get user's active program
  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) return false;

  const { data: program } = await supabase
    .from('programs')
    .select('*')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .single();

  if (!program) return false;

  // Update the template_snapshot with new step goal
  const updatedSnapshot = {
    ...program.template_snapshot,
    stepGoal,
  };

  const { error } = await supabase
    .from('programs')
    .update({ template_snapshot: updatedSnapshot })
    .eq('id', program.id);

  if (error) {
    console.error('Error updating step goal:', error);
    return false;
  }

  revalidatePath('/');
  revalidatePath('/settings');
  revalidatePath('/today');
  return true;
}

// =============================================
// PROGRAM STATS AND COMPLETION
// =============================================

export async function getProgramStats(programId: string): Promise<ProgramStats | null> {
  const { userId } = await auth();
  if (!userId) return null;

  const supabase = createServerClient();

  // Get program details
  const { data: program } = await supabase
    .from('programs')
    .select('*, daily_checkins(*)')
    .eq('id', programId)
    .single();

  if (!program) return null;

  const checkins = program.daily_checkins || [];
  const totalDays = checkins.length;
  const avgScore = totalDays > 0
    ? Math.round(checkins.reduce((sum: number, c: { daily_score: number }) => sum + c.daily_score, 0) / totalDays)
    : 0;

  // Get workout and protein completion counts
  const { data: items } = await supabase
    .from('checkin_items')
    .select('*, bnn_definition:bnn_definitions(*)')
    .in('checkin_id', checkins.map((c: { id: string }) => c.id))
    .eq('completed', true);

  let workoutsCompleted = 0;
  let proteinHitDays = 0;

  if (items) {
    workoutsCompleted = items.filter(
      (i: { bnn_definition: { name: string } }) =>
        i.bnn_definition?.name === 'Workout Completed'
    ).length;
    proteinHitDays = items.filter(
      (i: { bnn_definition: { name: string } }) =>
        i.bnn_definition?.name === 'Protein Target Hit'
    ).length;
  }

  return {
    avgScore,
    workoutsCompleted,
    proteinHitDays,
    totalDays,
    cycleNumber: program.cycle_number || 1,
  };
}

export async function restartProgram(programId: string): Promise<Program | null> {
  const { userId } = await auth();
  if (!userId) return null;

  const supabase = createServerClient();

  // Get user and current program
  const { data: user } = await supabase
    .from('users')
    .select('*')
    .eq('clerk_id', userId)
    .single();

  if (!user) return null;

  const { data: currentProgram } = await supabase
    .from('programs')
    .select('*')
    .eq('id', programId)
    .single();

  if (!currentProgram) return null;

  // Mark current program as completed
  await supabase
    .from('programs')
    .update({
      status: 'completed',
      completed_at: new Date().toISOString(),
    })
    .eq('id', programId);

  // Get the original template
  const template = getTemplateById(currentProgram.template_id);
  if (!template) return null;

  // Recalculate macros using current weight
  const goalRate = (user.goal_rate as GoalRate) || 'standard';
  let newMacros = template.macros;

  if (user.sex && user.sex !== 'prefer_not_to_say' &&
      user.current_weight_lbs && user.birthdate && user.activity_level) {
    const age = calculateAgeFromBirthdate(user.birthdate);
    const calculated = calculateMacros({
      sex: user.sex as 'male' | 'female',
      weight_lbs: user.current_weight_lbs,
      height_inches: user.height_inches || undefined,
      age,
      activity_level: user.activity_level,
      goal_rate: goalRate,
      target_weight_lbs: user.target_weight_lbs || undefined,
    });
    newMacros = {
      calories: calculated.calories,
      protein: calculated.protein,
      carbs: calculated.carbs,
      fat: calculated.fat,
    };
  }

  // Create customized template snapshot for new cycle
  const templateSnapshot: ProgramTemplate = {
    ...template,
    macros: newMacros,
    // Apply aggressive guidance if applicable
    weeklyGuidance: goalRate === 'aggressive' && currentProgram.template_id === 'fat-loss-12-week'
      ? FAT_LOSS_PROGRAM_AGGRESSIVE_GUIDANCE
      : template.weeklyGuidance,
  };

  // Create new program with incremented cycle number
  const today = new Date().toISOString().split('T')[0];
  const newCycleNumber = (currentProgram.cycle_number || 1) + 1;

  const { data: newProgram, error } = await supabase
    .from('programs')
    .insert({
      user_id: user.id,
      template_id: currentProgram.template_id,
      template_snapshot: templateSnapshot,
      name: template.name,
      start_date: today,
      duration_weeks: template.duration_weeks,
      status: 'active',
      cycle_number: newCycleNumber,
      parent_program_id: programId,
    })
    .select()
    .single();

  if (error) {
    console.error('Error creating new program cycle:', error);
    return null;
  }

  // Create BNN definitions for new program
  const bnnInserts = templateSnapshot.bnns.map((bnn, index) => ({
    program_id: newProgram.id,
    name: bnn.name,
    description: null,
    points: bnn.points,
    sort_order: index,
    is_primary: bnn.is_primary,
    must_complete_before: bnn.must_complete_before || null,
  }));

  await supabase.from('bnn_definitions').insert(bnnInserts);

  revalidatePath('/');
  return newProgram as Program;
}

// =============================================
// PROGRAM HISTORY
// =============================================

export async function getProgramHistory(): Promise<Program[]> {
  const { userId } = await auth();
  if (!userId) return [];

  const supabase = createServerClient();

  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) return [];

  const { data: programs } = await supabase
    .from('programs')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  return (programs || []) as Program[];
}

// =============================================
// PROGRAM RESET (DEV UTILITY)
// =============================================

export async function resetUserProgram(): Promise<{ success: boolean; error?: string }> {
  console.log('[resetUserProgram] Starting reset...');

  const { userId } = await auth();
  if (!userId) {
    console.log('[resetUserProgram] Not authenticated');
    return { success: false, error: 'Not authenticated' };
  }
  console.log('[resetUserProgram] Authenticated user:', userId);

  const supabase = createServerClient();

  // Get user
  const { data: user, error: userError } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (userError) {
    console.log('[resetUserProgram] User query error:', userError);
    return { success: false, error: 'User query failed' };
  }

  if (!user) {
    console.log('[resetUserProgram] User not found');
    return { success: false, error: 'User not found' };
  }
  console.log('[resetUserProgram] Found user:', user.id);

  // Get all user's programs
  const { data: programs, error: programsError } = await supabase
    .from('programs')
    .select('id')
    .eq('user_id', user.id);

  if (programsError) {
    console.log('[resetUserProgram] Programs query error:', programsError);
    return { success: false, error: 'Programs query failed' };
  }
  console.log('[resetUserProgram] Found programs:', programs?.length || 0);

  if (programs && programs.length > 0) {
    const programIds = programs.map(p => p.id);
    console.log('[resetUserProgram] Program IDs to delete:', programIds);

    // Delete checkin items first (foreign key constraint)
    const { data: checkins, error: checkinsError } = await supabase
      .from('daily_checkins')
      .select('id')
      .in('program_id', programIds);

    if (checkinsError) {
      console.log('[resetUserProgram] Checkins query error:', checkinsError);
    }
    console.log('[resetUserProgram] Found checkins:', checkins?.length || 0);

    if (checkins && checkins.length > 0) {
      const checkinIds = checkins.map(c => c.id);
      const { error: itemsDeleteError } = await supabase.from('checkin_items').delete().in('checkin_id', checkinIds);
      if (itemsDeleteError) console.log('[resetUserProgram] Checkin items delete error:', itemsDeleteError);
    }

    // Delete daily checkins
    const { error: checkinsDeleteError } = await supabase.from('daily_checkins').delete().in('program_id', programIds);
    if (checkinsDeleteError) console.log('[resetUserProgram] Daily checkins delete error:', checkinsDeleteError);

    // Delete BNN definitions
    const { error: bnnDeleteError } = await supabase.from('bnn_definitions').delete().in('program_id', programIds);
    if (bnnDeleteError) console.log('[resetUserProgram] BNN delete error:', bnnDeleteError);

    // Delete photo sessions and photos - query by user_id instead of program_id
    // since program_id might not be set on older sessions
    const { data: photoSessions, error: photoQueryError } = await supabase
      .from('photo_sessions')
      .select('id')
      .eq('user_id', user.id);

    if (photoQueryError) {
      console.log('[resetUserProgram] Photo sessions query error:', photoQueryError);
    }
    console.log('[resetUserProgram] Found photo sessions:', photoSessions?.length || 0);

    if (photoSessions && photoSessions.length > 0) {
      const sessionIds = photoSessions.map(s => s.id);
      const { error: photosDeleteError } = await supabase.from('photos').delete().in('session_id', sessionIds);
      if (photosDeleteError) console.log('[resetUserProgram] Photos delete error:', photosDeleteError);

      const { error: sessionsDeleteError } = await supabase.from('photo_sessions').delete().in('id', sessionIds);
      if (sessionsDeleteError) console.log('[resetUserProgram] Photo sessions delete error:', sessionsDeleteError);
    }

    // Delete programs
    const { error: programsDeleteError } = await supabase.from('programs').delete().in('id', programIds);
    if (programsDeleteError) {
      console.log('[resetUserProgram] Programs delete error:', programsDeleteError);
      return { success: false, error: 'Failed to delete programs' };
    }
    console.log('[resetUserProgram] Programs deleted successfully');
  }

  // Reset onboarding status
  const { error: updateError } = await supabase
    .from('users')
    .update({ onboarding_completed: false })
    .eq('id', user.id);

  if (updateError) {
    console.log('[resetUserProgram] User update error:', updateError);
    return { success: false, error: 'Failed to reset onboarding status' };
  }
  console.log('[resetUserProgram] Onboarding reset successfully');

  revalidatePath('/');
  console.log('[resetUserProgram] Reset complete!');
  return { success: true };
}
