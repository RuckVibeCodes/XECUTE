'use server';

import { auth } from '@clerk/nextjs/server';
import { createServerClient } from '@/lib/db/supabase';
import { revalidatePath } from 'next/cache';
import { format, startOfWeek, addDays, differenceInWeeks, parseISO } from 'date-fns';
import { toZonedTime } from 'date-fns-tz';
import type {
  WorkoutPreferences,
  WorkoutTemplate,
  ExerciseSet,
  CompletionType,
  EnergyLevel,
  AudioCueType,
  MediaGender,
  TrainingLocation,
} from '@/lib/types';
import { getWeeklyWorkouts, getWorkoutTemplateById } from '@/lib/workout-templates';
import { generateWeeklyPlan, type EquipmentLevel } from '@/lib/workout-generator';
import {
  generateAIWeeklyPlan,
  type GeneratedExercise as AIGeneratedExercise,
  type EquipmentLevel as AIEquipmentLevel,
  type DifficultyLevel,
  type WorkoutSplit,
} from '@/lib/api/workout-ai';
import { fetchExercises } from '@/lib/exercises/musclewiki-api';

// =============================================
// WORKOUT PREFERENCES
// =============================================

export async function getWorkoutPreferences(): Promise<WorkoutPreferences | null> {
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

  // Get preferences
  const { data: prefs } = await supabase
    .from('workout_preferences')
    .select('*')
    .eq('user_id', user.id)
    .single();

  if (!prefs) return null;

  return {
    userId: prefs.user_id,
    liftingDaysPerWeek: prefs.lifting_days_per_week,
    cardioDaysPerWeek: prefs.cardio_days_per_week,
    equipmentAvailable: prefs.equipment_available as string[],
    preferredSplit: prefs.preferred_split,
    defaultRestCompound: prefs.default_rest_compound,
    defaultRestIsolation: prefs.default_rest_isolation,
    audioCueType: prefs.audio_cue_type as AudioCueType,
    mediaGender: (prefs.media_gender as MediaGender) || 'male',
  };
}

export async function saveWorkoutPreferences(
  preferences: Omit<WorkoutPreferences, 'userId'>
): Promise<{ success: boolean; error?: string }> {
  const { userId } = await auth();
  if (!userId) return { success: false, error: 'Not authenticated' };

  const supabase = createServerClient();

  // Get user
  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) return { success: false, error: 'User not found' };

  // Upsert preferences
  const { error } = await supabase
    .from('workout_preferences')
    .upsert({
      user_id: user.id,
      lifting_days_per_week: preferences.liftingDaysPerWeek,
      cardio_days_per_week: preferences.cardioDaysPerWeek,
      equipment_available: preferences.equipmentAvailable,
      preferred_split: preferences.preferredSplit,
      default_rest_compound: preferences.defaultRestCompound ?? 120,
      default_rest_isolation: preferences.defaultRestIsolation ?? 60,
      audio_cue_type: preferences.audioCueType ?? 'beep',
      media_gender: preferences.mediaGender ?? 'male',
      updated_at: new Date().toISOString(),
    });

  if (error) {
    console.error('Error saving workout preferences:', error);
    return { success: false, error: error.message };
  }

  revalidatePath('/workout');
  return { success: true };
}

// =============================================
// WEEKLY WORKOUT QUEUE
// =============================================

interface WeeklyWorkoutItem {
  id: string;
  workoutTemplateId: string | null;
  workoutName: string;
  workoutType: string;
  isPriority: boolean;
  completedAt: string | null;
  template: WorkoutTemplate | null;
}

export async function getWeeklyWorkoutQueue(
  weekStart?: string
): Promise<WeeklyWorkoutItem[]> {
  const { userId } = await auth();
  if (!userId) return [];

  const supabase = createServerClient();

  // Get user
  const { data: user } = await supabase
    .from('users')
    .select('id, timezone')
    .eq('clerk_id', userId)
    .single();

  if (!user) return [];

  // Get week start date
  const now = new Date();
  const zonedNow = toZonedTime(now, user.timezone);
  const weekStartDate = weekStart || format(startOfWeek(zonedNow, { weekStartsOn: 1 }), 'yyyy-MM-dd');

  // Get weekly workouts
  const { data: workouts } = await supabase
    .from('weekly_workouts')
    .select('*')
    .eq('user_id', user.id)
    .eq('week_start', weekStartDate)
    .order('is_priority', { ascending: false })
    .order('created_at', { ascending: true });

  if (!workouts || workouts.length === 0) {
    // Generate weekly workouts if not exists
    return await generateWeeklyWorkouts(user.id, weekStartDate);
  }

  // Map to response format
  return workouts.map((w) => ({
    id: w.id,
    workoutTemplateId: w.workout_template_id,
    workoutName: w.workout_name,
    workoutType: w.workout_type,
    isPriority: w.is_priority,
    completedAt: w.completed_at,
    template: w.workout_template_id ? getWorkoutTemplateById(w.workout_template_id) ?? null : null,
  }));
}

async function generateWeeklyWorkouts(
  internalUserId: string,
  weekStart: string
): Promise<WeeklyWorkoutItem[]> {
  const supabase = createServerClient();

  // Get user preferences
  const { data: prefs } = await supabase
    .from('workout_preferences')
    .select('*')
    .eq('user_id', internalUserId)
    .single();

  // Use defaults if no preferences
  const liftingDays = prefs?.lifting_days_per_week ?? 4;
  const cardioDays = prefs?.cardio_days_per_week ?? 2;

  // Determine equipment level from user preferences
  const equipmentRaw = prefs?.equipment_available as string[] | undefined;
  const aiEquipment: AIEquipmentLevel = deriveEquipmentLevel(equipmentRaw);

  // Get difficulty level (default to intermediate)
  const difficulty: DifficultyLevel = (prefs?.difficulty_level as DifficultyLevel) || 'intermediate';

  // Calculate week number for workout rotation
  const programStartDate = new Date('2025-01-01');
  const currentWeekStart = parseISO(weekStart);
  const weekNumber = differenceInWeeks(currentWeekStart, programStartDate);

  // Get previous week's core lifts for progressive overload consistency
  const previousCoreLifts = await getPreviousWeekCoreLifts(internalUserId, weekStart);

  let workoutsToInsert: {
    user_id: string;
    week_start: string;
    workout_template_id: string | null;
    workout_type: string;
    workout_name: string;
    is_priority: boolean;
    generated_exercises?: object;
  }[] = [];

  try {
    console.log(`[WorkoutGen] Generating AI workouts for week ${weekNumber}, ${liftingDays} days, ${aiEquipment} equipment`);

    // Generate workouts using AI (OpenAI-powered)
    const aiWorkouts = await generateAIWeeklyPlan({
      liftingDays,
      equipment: aiEquipment,
      difficulty,
      weekNumber,
      previousWeekCoreLifts: previousCoreLifts,
    });

    if (aiWorkouts.length > 0) {
      // Enhance AI workouts with MuscleWiki video data
      const enhancedWorkouts = await Promise.all(
        aiWorkouts.map(async (workout) => {
          const exercisesWithVideos = await enhanceExercisesWithVideos(workout.exercises);
          return { ...workout, exercises: exercisesWithVideos };
        })
      );

      // Convert to database format
      workoutsToInsert = enhancedWorkouts.map((workout) => ({
        user_id: internalUserId,
        week_start: weekStart,
        workout_template_id: workout.id,
        workout_type: 'strength_priority',
        workout_name: workout.name,
        is_priority: true,
        generated_exercises: workout.exercises,
      }));

      console.log(`[WorkoutGen] Successfully generated ${aiWorkouts.length} AI workouts`);
    } else {
      throw new Error('AI returned no workouts');
    }

    // Add cardio workouts from static templates
    const staticConfig = getWeeklyWorkouts(liftingDays, cardioDays, aiEquipment as TrainingLocation);

    for (const cardioTemplate of staticConfig.cardio) {
      workoutsToInsert.push({
        user_id: internalUserId,
        week_start: weekStart,
        workout_template_id: cardioTemplate.id,
        workout_type: cardioTemplate.type,
        workout_name: cardioTemplate.name,
        is_priority: false,
      });
    }

    for (const recoveryTemplate of staticConfig.recovery) {
      workoutsToInsert.push({
        user_id: internalUserId,
        week_start: weekStart,
        workout_template_id: recoveryTemplate.id,
        workout_type: recoveryTemplate.type,
        workout_name: recoveryTemplate.name,
        is_priority: false,
      });
    }

  } catch (error) {
    console.warn('[WorkoutGen] AI generation failed, falling back to MuscleWiki generator:', error);

    // Fallback to old MuscleWiki-based generator
    try {
      const equipment: EquipmentLevel = aiEquipment as EquipmentLevel;
      const dynamicWorkouts = await generateWeeklyPlan({
        liftingDays,
        equipment,
        weekNumber,
        difficulty: difficulty,
      });

      workoutsToInsert = dynamicWorkouts.map((workout, index) => ({
        user_id: internalUserId,
        week_start: weekStart,
        workout_template_id: workout.id,
        workout_type: 'strength_priority',
        workout_name: workout.name,
        is_priority: index < liftingDays,
        generated_exercises: workout.exercises,
      }));

      const staticConfig = getWeeklyWorkouts(liftingDays, cardioDays, aiEquipment as TrainingLocation);
      for (const cardioTemplate of staticConfig.cardio) {
        workoutsToInsert.push({
          user_id: internalUserId,
          week_start: weekStart,
          workout_template_id: cardioTemplate.id,
          workout_type: cardioTemplate.type,
          workout_name: cardioTemplate.name,
          is_priority: false,
        });
      }
      for (const recoveryTemplate of staticConfig.recovery) {
        workoutsToInsert.push({
          user_id: internalUserId,
          week_start: weekStart,
          workout_template_id: recoveryTemplate.id,
          workout_type: recoveryTemplate.type,
          workout_name: recoveryTemplate.name,
          is_priority: false,
        });
      }
    } catch (fallbackError) {
      // Final fallback to static templates
      console.warn('[WorkoutGen] MuscleWiki fallback failed, using static templates:', fallbackError);

      const location = (prefs?.equipment_available as TrainingLocation) ?? 'gym';
      const config = getWeeklyWorkouts(liftingDays, cardioDays, location);

      workoutsToInsert = [
        ...config.priority.map((template) => ({
          user_id: internalUserId,
          week_start: weekStart,
          workout_template_id: template.id,
          workout_type: template.type,
          workout_name: template.name,
          is_priority: true,
        })),
        ...config.cardio.map((template) => ({
          user_id: internalUserId,
          week_start: weekStart,
          workout_template_id: template.id,
          workout_type: template.type,
          workout_name: template.name,
          is_priority: false,
        })),
        ...config.recovery.map((template) => ({
          user_id: internalUserId,
          week_start: weekStart,
          workout_template_id: template.id,
          workout_type: template.type,
          workout_name: template.name,
          is_priority: false,
        })),
      ];
    }
  }

  // Insert workouts
  const { data: inserted, error } = await supabase
    .from('weekly_workouts')
    .insert(workoutsToInsert)
    .select();

  if (error) {
    console.error('[WorkoutGen] Error inserting weekly workouts:', error);
    return [];
  }

  return (inserted || []).map((w) => ({
    id: w.id,
    workoutTemplateId: w.workout_template_id,
    workoutName: w.workout_name,
    workoutType: w.workout_type,
    isPriority: w.is_priority,
    completedAt: w.completed_at,
    template: w.workout_template_id ? getWorkoutTemplateById(w.workout_template_id) ?? null : null,
  }));
}

// Helper: Derive equipment level from user's equipment list
function deriveEquipmentLevel(equipment?: string[]): AIEquipmentLevel {
  if (!equipment || equipment.length === 0) return 'gym';

  const hasBarbell = equipment.includes('barbell');
  const hasCable = equipment.includes('cable');
  const hasMachine = equipment.includes('machine');
  const hasDumbbell = equipment.includes('dumbbell');
  const hasKettlebell = equipment.includes('kettlebell');
  const hasBands = equipment.includes('bands');

  if (hasCable || hasMachine) return 'gym';
  if (hasBarbell) return 'home_full';
  if (hasDumbbell || hasKettlebell || hasBands) return 'home_basic';
  return 'bodyweight';
}

// Helper: Get previous week's core lifts for progressive overload
async function getPreviousWeekCoreLifts(
  userId: string,
  currentWeekStart: string
): Promise<Record<WorkoutSplit, string[]> | undefined> {
  const supabase = createServerClient();

  // Get previous week's start date
  const prevWeekStart = addDays(parseISO(currentWeekStart), -7).toISOString().split('T')[0];

  const { data: prevWorkouts } = await supabase
    .from('weekly_workouts')
    .select('workout_name, generated_exercises')
    .eq('user_id', userId)
    .eq('week_start', prevWeekStart)
    .eq('is_priority', true);

  if (!prevWorkouts || prevWorkouts.length === 0) return undefined;

  const coreLifts: Record<WorkoutSplit, string[]> = {
    push: [],
    pull: [],
    legs: [],
    upper: [],
    lower: [],
    full_body: [],
  };

  for (const workout of prevWorkouts) {
    const exercises = workout.generated_exercises as AIGeneratedExercise[] | null;
    if (!exercises) continue;

    // Determine split from workout name
    const nameLower = workout.workout_name.toLowerCase();
    let split: WorkoutSplit = 'full_body';
    if (nameLower.includes('push') || nameLower.includes('chest')) split = 'push';
    else if (nameLower.includes('pull') || nameLower.includes('back')) split = 'pull';
    else if (nameLower.includes('leg') || nameLower.includes('lower')) split = 'legs';
    else if (nameLower.includes('upper')) split = 'upper';

    // Extract core lifts
    const coreLiftNames = exercises
      .filter((ex) => ex.isCore)
      .map((ex) => ex.name);

    if (coreLiftNames.length > 0) {
      coreLifts[split] = coreLiftNames;
    }
  }

  return coreLifts;
}

// Helper: Enhance AI exercises with MuscleWiki video data
async function enhanceExercisesWithVideos(
  exercises: AIGeneratedExercise[]
): Promise<(AIGeneratedExercise & { videoUrl?: string; muscleWikiId?: number })[]> {
  const enhanced = await Promise.all(
    exercises.map(async (exercise) => {
      try {
        // Search MuscleWiki for matching exercise
        const searchTerm = exercise.videoSearchTerm || exercise.name;
        const results = await fetchExercises({ name: searchTerm });

        if (results.length > 0) {
          // Find best match by equipment if possible
          const match = results.find(
            (r) => r.equipment?.toLowerCase() === exercise.equipment?.toLowerCase()
          ) || results[0];

          return {
            ...exercise,
            videoUrl: match.videoUrl,
            muscleWikiId: match.id,
          };
        }

        // Try searching by muscle group as fallback
        const muscleResults = await fetchExercises({ target: exercise.muscleGroup });
        const muscleMatch = muscleResults.find(
          (r) => r.name.toLowerCase().includes(exercise.name.toLowerCase().split(' ')[0])
        );

        if (muscleMatch) {
          return {
            ...exercise,
            videoUrl: muscleMatch.videoUrl,
            muscleWikiId: muscleMatch.id,
          };
        }

        return exercise;
      } catch (error) {
        console.warn(`[WorkoutGen] Failed to find video for ${exercise.name}:`, error);
        return exercise;
      }
    })
  );

  return enhanced;
}

// =============================================
// WORKOUT COMPLETION
// =============================================

interface CompleteWorkoutParams {
  weeklyWorkoutId: string;
  completionType: CompletionType;
  durationMinutes?: number;
  notes?: string;
  energyLevel?: EnergyLevel;
  exerciseLogs?: {
    exerciseId: string;
    exerciseName: string;
    sets: ExerciseSet[];
    notes?: string;
  }[];
}

export async function completeWorkout(
  params: CompleteWorkoutParams
): Promise<{ success: boolean; workoutId?: string; error?: string }> {
  const { userId } = await auth();
  if (!userId) return { success: false, error: 'Not authenticated' };

  const supabase = createServerClient();

  // Get user
  const { data: user } = await supabase
    .from('users')
    .select('id, timezone')
    .eq('clerk_id', userId)
    .single();

  if (!user) return { success: false, error: 'User not found' };

  // Get weekly workout
  const { data: weeklyWorkout } = await supabase
    .from('weekly_workouts')
    .select('*')
    .eq('id', params.weeklyWorkoutId)
    .eq('user_id', user.id)
    .single();

  if (!weeklyWorkout) {
    return { success: false, error: 'Workout not found' };
  }

  // Get today's date in user timezone
  const now = new Date();
  const zonedNow = toZonedTime(now, user.timezone);
  const today = format(zonedNow, 'yyyy-MM-dd');

  // Create completed workout
  const { data: completedWorkout, error: workoutError } = await supabase
    .from('completed_workouts')
    .insert({
      user_id: user.id,
      workout_template_id: weeklyWorkout.workout_template_id,
      weekly_workout_id: weeklyWorkout.id,
      workout_date: today,
      workout_name: weeklyWorkout.workout_name,
      completion_type: params.completionType,
      duration_minutes: params.durationMinutes,
      notes: params.notes,
      energy_level: params.energyLevel,
      completed_at: now.toISOString(),
    })
    .select()
    .single();

  if (workoutError) {
    console.error('Error creating completed workout:', workoutError);
    return { success: false, error: workoutError.message };
  }

  // Insert exercise logs if provided
  if (params.exerciseLogs && params.exerciseLogs.length > 0) {
    const logsToInsert = params.exerciseLogs.map((log) => ({
      completed_workout_id: completedWorkout.id,
      exercise_id: log.exerciseId,
      exercise_name: log.exerciseName,
      sets: log.sets,
      notes: log.notes,
    }));

    const { error: logsError } = await supabase
      .from('exercise_logs')
      .insert(logsToInsert);

    if (logsError) {
      console.error('Error inserting exercise logs:', logsError);
      // Don't fail the whole operation for log errors
    }
  }

  // Mark weekly workout as completed
  const { error: updateError } = await supabase
    .from('weekly_workouts')
    .update({ completed_at: now.toISOString() })
    .eq('id', params.weeklyWorkoutId);

  if (updateError) {
    console.error('Error updating weekly workout:', updateError);
  }

  revalidatePath('/workout');
  revalidatePath('/today');

  return { success: true, workoutId: completedWorkout.id };
}

// Quick complete - minimal friction
export async function quickCompleteWorkout(
  weeklyWorkoutId: string,
  durationMinutes?: number,
  energyLevel?: EnergyLevel
): Promise<{ success: boolean; error?: string }> {
  return completeWorkout({
    weeklyWorkoutId,
    completionType: 'quick',
    durationMinutes,
    energyLevel,
  });
}

// =============================================
// EXERCISE HISTORY (for progressive overload)
// =============================================

interface ExerciseHistory {
  date: string;
  sets: ExerciseSet[];
  notes: string | null;
}

export async function getExerciseHistory(
  exerciseId: string,
  limit: number = 5
): Promise<ExerciseHistory[]> {
  const { userId } = await auth();
  if (!userId) return [];

  const supabase = createServerClient();

  // Get user
  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) return [];

  // Get exercise history
  const { data: logs } = await supabase
    .from('exercise_logs')
    .select(`
      sets,
      notes,
      completed_workouts!inner (
        workout_date,
        user_id
      )
    `)
    .eq('exercise_id', exerciseId)
    .eq('completed_workouts.user_id', user.id)
    .order('completed_workouts(workout_date)', { ascending: false })
    .limit(limit);

  if (!logs) return [];

  return logs.map((log) => ({
    date: (log.completed_workouts as unknown as { workout_date: string }).workout_date,
    sets: log.sets as ExerciseSet[],
    notes: log.notes,
  }));
}

// Get last performance for an exercise
export async function getLastExercisePerformance(
  exerciseId: string
): Promise<ExerciseHistory | null> {
  const history = await getExerciseHistory(exerciseId, 1);
  return history[0] || null;
}

// =============================================
// EXERCISE PREFERENCES (swaps)
// =============================================

export async function swapExercise(
  originalExerciseId: string,
  replacementExerciseId: string
): Promise<{ success: boolean; error?: string }> {
  const { userId } = await auth();
  if (!userId) return { success: false, error: 'Not authenticated' };

  const supabase = createServerClient();

  // Get user
  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) return { success: false, error: 'User not found' };

  // Upsert preference
  const { error } = await supabase
    .from('exercise_preferences')
    .upsert({
      user_id: user.id,
      original_exercise_id: originalExerciseId,
      replacement_exercise_id: replacementExerciseId,
    });

  if (error) {
    console.error('Error saving exercise preference:', error);
    return { success: false, error: error.message };
  }

  revalidatePath('/workout');
  return { success: true };
}

export async function getExercisePreferences(): Promise<
  Record<string, string>
> {
  const { userId } = await auth();
  if (!userId) return {};

  const supabase = createServerClient();

  // Get user
  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) return {};

  // Get preferences
  const { data: prefs } = await supabase
    .from('exercise_preferences')
    .select('original_exercise_id, replacement_exercise_id')
    .eq('user_id', user.id);

  if (!prefs) return {};

  // Convert to map
  const prefMap: Record<string, string> = {};
  prefs.forEach((p) => {
    prefMap[p.original_exercise_id] = p.replacement_exercise_id;
  });

  return prefMap;
}

// =============================================
// EXERCISE ALTERNATIVES
// =============================================

export interface AlternativeExercise {
  id: string;
  name: string;
  equipment: string | null;
  primaryMuscle: string;
  difficulty: string;
  videoUrl?: string;
  instructions: string[];
}

// Map our equipment types to MuscleWiki categories (include singular/plural variants)
const EQUIPMENT_TO_CATEGORIES: Record<string, string[]> = {
  bodyweight: ['Bodyweight', 'Body Weight', 'Calisthenics'],
  home_basic: ['Bodyweight', 'Body Weight', 'Dumbbell', 'Dumbbells', 'Band', 'Bands', 'Resistance Band'],
  home_full: ['Bodyweight', 'Body Weight', 'Dumbbell', 'Dumbbells', 'Band', 'Bands', 'Resistance Band', 'Kettlebell', 'Kettlebells'],
  gym: ['Barbell', 'Dumbbell', 'Dumbbells', 'Cable', 'Cables', 'Machine', 'Machines', 'Bodyweight', 'Body Weight', 'Smith Machine', 'EZ Bar'],
};

// Map common muscle names to MuscleWiki target names
const MUSCLE_NAME_MAP: Record<string, string> = {
  'chest': 'Chest',
  'pectorals': 'Chest',
  'shoulders': 'Shoulders',
  'delts': 'Shoulders',
  'triceps': 'Triceps',
  'biceps': 'Biceps',
  'back': 'Lats',
  'lats': 'Lats',
  'middle back': 'Middle Back',
  'lower back': 'Lower Back',
  'quadriceps': 'Quads',
  'quads': 'Quads',
  'hamstrings': 'Hamstrings',
  'glutes': 'Glutes',
  'calves': 'Calves',
  'abdominals': 'Abs',
  'abs': 'Abs',
  'core': 'Abs',
  'forearms': 'Forearms',
  'traps': 'Traps',
};

/**
 * Fetch alternative exercises for a given exercise
 * Finds exercises targeting the same muscle group with equipment/difficulty filters
 */
export async function getAlternativeExercises(
  currentExerciseId: string,
  targetMuscle: string,
  options?: {
    userEquipment?: string; // 'bodyweight' | 'home_basic' | 'home_full' | 'gym'
    difficulty?: 'easier' | 'same' | 'harder';
    limit?: number;
  }
): Promise<AlternativeExercise[]> {
  const { fetchExercises } = await import('@/lib/exercises/musclewiki-api');

  try {
    // Normalize the muscle name for MuscleWiki API
    const normalizedMuscle = MUSCLE_NAME_MAP[targetMuscle.toLowerCase()] || targetMuscle;

    // Get allowed equipment categories based on user's setup
    const allowedCategories = options?.userEquipment
      ? EQUIPMENT_TO_CATEGORIES[options.userEquipment] || EQUIPMENT_TO_CATEGORIES.gym
      : null;

    // Fetch exercises targeting the same muscle
    const exercises = await fetchExercises({ target: normalizedMuscle });

    // Filter out the current exercise
    let filtered = exercises.filter(
      (e) => e.id.toString() !== currentExerciseId && !currentExerciseId.includes(e.id.toString())
    );

    // Filter by user's available equipment
    if (allowedCategories) {
      filtered = filtered.filter((e) => {
        const exerciseCategory = e.category || e.equipment || '';
        return allowedCategories.some(
          (cat) => exerciseCategory.toLowerCase().includes(cat.toLowerCase())
        );
      });
    }

    // Filter by difficulty if specified
    if (options?.difficulty && options.difficulty !== 'same') {
      const difficultyOrder = ['beginner', 'intermediate', 'advanced'];
      const currentExercise = exercises.find(
        (e) => e.id.toString() === currentExerciseId || currentExerciseId.includes(e.id.toString())
      );
      const currentDiffIndex = difficultyOrder.indexOf(
        currentExercise?.difficulty?.toLowerCase() || 'intermediate'
      );

      if (options.difficulty === 'easier') {
        filtered = filtered.filter(
          (e) => difficultyOrder.indexOf(e.difficulty?.toLowerCase() || 'intermediate') <= currentDiffIndex
        );
      } else if (options.difficulty === 'harder') {
        filtered = filtered.filter(
          (e) => difficultyOrder.indexOf(e.difficulty?.toLowerCase() || 'intermediate') >= currentDiffIndex
        );
      }
    }

    // Sort by relevance: bodyweight first if user has limited equipment
    if (options?.userEquipment === 'bodyweight' || options?.userEquipment === 'home_basic') {
      filtered.sort((a, b) => {
        const aIsBodyweight = (a.category || a.equipment || '').toLowerCase().includes('bodyweight');
        const bIsBodyweight = (b.category || b.equipment || '').toLowerCase().includes('bodyweight');
        if (aIsBodyweight && !bIsBodyweight) return -1;
        if (!aIsBodyweight && bIsBodyweight) return 1;
        return 0;
      });
    }

    // Limit results
    const limit = options?.limit || 15;
    const limited = filtered.slice(0, limit);

    // Map to our interface
    return limited.map((e) => ({
      id: `mw_${e.id}`,
      name: e.name,
      equipment: e.category || e.equipment || null,
      primaryMuscle: e.target,
      difficulty: e.difficulty || 'Intermediate',
      videoUrl: e.videoUrl,
      instructions: e.instructions || [],
    }));
  } catch (error) {
    console.error('Error fetching alternative exercises:', error);
    return [];
  }
}

// =============================================
// WORKOUT STATS
// =============================================

interface WorkoutStats {
  totalWorkouts: number;
  thisWeekWorkouts: number;
  currentStreak: number;
  avgDuration: number;
}

// =============================================
// WORKOUT HISTORY
// =============================================

export interface CompletedWorkoutWithExercises {
  id: string;
  workoutDate: string;
  workoutName: string;
  completionType: CompletionType;
  durationMinutes: number | null;
  energyLevel: EnergyLevel | null;
  notes: string | null;
  completedAt: string;
  exercises: {
    exerciseId: string;
    exerciseName: string;
    sets: ExerciseSet[];
    notes: string | null;
  }[];
  // Computed stats
  totalVolume: number;
  totalSets: number;
  prsHit: number;
}

export async function getWorkoutHistory(
  limit: number = 20,
  offset: number = 0
): Promise<CompletedWorkoutWithExercises[]> {
  const { userId } = await auth();
  if (!userId) return [];

  const supabase = createServerClient();

  // Get user
  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) return [];

  // Get completed workouts with exercise logs
  const { data: workouts } = await supabase
    .from('completed_workouts')
    .select(`
      id,
      workout_date,
      workout_name,
      completion_type,
      duration_minutes,
      energy_level,
      notes,
      completed_at,
      exercise_logs (
        exercise_id,
        exercise_name,
        sets,
        notes
      )
    `)
    .eq('user_id', user.id)
    .order('workout_date', { ascending: false })
    .range(offset, offset + limit - 1);

  if (!workouts) return [];

  return workouts.map((w) => {
    const exercises = (w.exercise_logs || []).map((log: { exercise_id: string; exercise_name: string; sets: ExerciseSet[]; notes: string | null }) => ({
      exerciseId: log.exercise_id,
      exerciseName: log.exercise_name,
      sets: log.sets as ExerciseSet[],
      notes: log.notes,
    }));

    // Calculate volume
    const totalVolume = exercises.reduce((sum, ex) => {
      return sum + ex.sets.reduce((setSum, set) => {
        return setSum + (set.weight || 0) * set.reps;
      }, 0);
    }, 0);

    const totalSets = exercises.reduce((sum, ex) => sum + ex.sets.length, 0);

    return {
      id: w.id,
      workoutDate: w.workout_date,
      workoutName: w.workout_name,
      completionType: w.completion_type as CompletionType,
      durationMinutes: w.duration_minutes,
      energyLevel: w.energy_level as EnergyLevel | null,
      notes: w.notes,
      completedAt: w.completed_at,
      exercises,
      totalVolume,
      totalSets,
      prsHit: 0, // TODO: Calculate from PR records
    };
  });
}

// Get a single workout by ID
export async function getWorkoutHistoryById(
  workoutId: string
): Promise<CompletedWorkoutWithExercises | null> {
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

  // Get completed workout with exercise logs
  const { data: workout } = await supabase
    .from('completed_workouts')
    .select(`
      id,
      workout_date,
      workout_name,
      completion_type,
      duration_minutes,
      energy_level,
      notes,
      completed_at,
      exercise_logs (
        exercise_id,
        exercise_name,
        sets,
        notes
      )
    `)
    .eq('id', workoutId)
    .eq('user_id', user.id)
    .single();

  if (!workout) return null;

  const exercises = (workout.exercise_logs || []).map((log: { exercise_id: string; exercise_name: string; sets: ExerciseSet[]; notes: string | null }) => ({
    exerciseId: log.exercise_id,
    exerciseName: log.exercise_name,
    sets: log.sets as ExerciseSet[],
    notes: log.notes,
  }));

  // Calculate volume
  const totalVolume = exercises.reduce((sum, ex) => {
    return sum + ex.sets.reduce((setSum, set) => {
      return setSum + (set.weight || 0) * set.reps;
    }, 0);
  }, 0);

  const totalSets = exercises.reduce((sum, ex) => sum + ex.sets.length, 0);

  // Count PRs
  const prsHit = exercises.reduce((sum, ex) => {
    return sum + ex.sets.filter((set) => set.isPR).length;
  }, 0);

  return {
    id: workout.id,
    workoutDate: workout.workout_date,
    workoutName: workout.workout_name,
    completionType: workout.completion_type as CompletionType,
    durationMinutes: workout.duration_minutes,
    energyLevel: workout.energy_level as EnergyLevel | null,
    notes: workout.notes,
    completedAt: workout.completed_at,
    exercises,
    totalVolume,
    totalSets,
    prsHit,
  };
}

// Get exercise PR history for charts
export interface ExercisePRDataPoint {
  date: string;
  weight: number;
  reps: number;
  estimated1RM: number;
}

export async function getExercisePRHistory(
  exerciseId: string
): Promise<ExercisePRDataPoint[]> {
  const { userId } = await auth();
  if (!userId) return [];

  const supabase = createServerClient();

  // Get user
  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) return [];

  // Get all exercise history (not just last 5)
  const { data: logs } = await supabase
    .from('exercise_logs')
    .select(`
      sets,
      completed_workouts!inner (
        workout_date,
        user_id
      )
    `)
    .eq('exercise_id', exerciseId)
    .eq('completed_workouts.user_id', user.id)
    .order('completed_workouts(workout_date)', { ascending: true });

  if (!logs) return [];

  // Extract max weight per session and calculate estimated 1RM
  return logs.map((log) => {
    const sets = log.sets as ExerciseSet[];
    const workoutInfo = log.completed_workouts as unknown as { workout_date: string };

    // Find the set with max weight
    let maxWeight = 0;
    let repsAtMax = 0;

    sets.forEach((set) => {
      if ((set.weight || 0) > maxWeight) {
        maxWeight = set.weight || 0;
        repsAtMax = set.reps;
      }
    });

    // Epley formula for estimated 1RM
    const estimated1RM = maxWeight > 0 && repsAtMax > 0
      ? Math.round(maxWeight * (1 + 0.0333 * repsAtMax))
      : 0;

    return {
      date: workoutInfo.workout_date,
      weight: maxWeight,
      reps: repsAtMax,
      estimated1RM,
    };
  }).filter((point) => point.weight > 0);
}

// Get all exercises user has done with their current PR
export interface ExercisePRSummary {
  exerciseId: string;
  exerciseName: string;
  currentPR: number;
  prDate: string;
  totalSessions: number;
}

export async function getAllExercisePRs(): Promise<ExercisePRSummary[]> {
  const { userId } = await auth();
  if (!userId) return [];

  const supabase = createServerClient();

  // Get user
  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) return [];

  // Get all exercise logs grouped by exercise
  const { data: logs } = await supabase
    .from('exercise_logs')
    .select(`
      exercise_id,
      exercise_name,
      sets,
      completed_workouts!inner (
        workout_date,
        user_id
      )
    `)
    .eq('completed_workouts.user_id', user.id);

  if (!logs) return [];

  // Group by exercise and find PR
  const exerciseMap = new Map<string, {
    name: string;
    maxWeight: number;
    prDate: string;
    sessions: number;
  }>();

  logs.forEach((log) => {
    const sets = log.sets as ExerciseSet[];
    const workoutInfo = log.completed_workouts as unknown as { workout_date: string };

    const maxWeight = sets.reduce((max, set) => Math.max(max, set.weight || 0), 0);

    const existing = exerciseMap.get(log.exercise_id);
    if (!existing) {
      exerciseMap.set(log.exercise_id, {
        name: log.exercise_name,
        maxWeight,
        prDate: workoutInfo.workout_date,
        sessions: 1,
      });
    } else {
      existing.sessions++;
      if (maxWeight > existing.maxWeight) {
        existing.maxWeight = maxWeight;
        existing.prDate = workoutInfo.workout_date;
      }
    }
  });

  // Convert to array and sort by PR weight
  return Array.from(exerciseMap.entries())
    .map(([id, data]) => ({
      exerciseId: id,
      exerciseName: data.name,
      currentPR: data.maxWeight,
      prDate: data.prDate,
      totalSessions: data.sessions,
    }))
    .filter((pr) => pr.currentPR > 0)
    .sort((a, b) => b.currentPR - a.currentPR);
}

export async function getWorkoutStats(): Promise<WorkoutStats | null> {
  const { userId } = await auth();
  if (!userId) return null;

  const supabase = createServerClient();

  // Get user
  const { data: user } = await supabase
    .from('users')
    .select('id, timezone')
    .eq('clerk_id', userId)
    .single();

  if (!user) return null;

  // Get week start
  const now = new Date();
  const zonedNow = toZonedTime(now, user.timezone);
  const weekStart = format(startOfWeek(zonedNow, { weekStartsOn: 1 }), 'yyyy-MM-dd');

  // Get all completed workouts
  const { data: workouts } = await supabase
    .from('completed_workouts')
    .select('workout_date, duration_minutes')
    .eq('user_id', user.id)
    .order('workout_date', { ascending: false });

  if (!workouts) {
    return {
      totalWorkouts: 0,
      thisWeekWorkouts: 0,
      currentStreak: 0,
      avgDuration: 0,
    };
  }

  // Calculate stats
  const totalWorkouts = workouts.length;
  const thisWeekWorkouts = workouts.filter(
    (w) => w.workout_date >= weekStart
  ).length;

  // Calculate average duration
  const durationsWithValues = workouts
    .map((w) => w.duration_minutes)
    .filter((d): d is number => d !== null);
  const avgDuration =
    durationsWithValues.length > 0
      ? Math.round(
          durationsWithValues.reduce((a, b) => a + b, 0) /
            durationsWithValues.length
        )
      : 0;

  // Calculate streak (consecutive days with workouts)
  let currentStreak = 0;
  const today = format(zonedNow, 'yyyy-MM-dd');
  let checkDate = today;

  for (let i = 0; i < 365; i++) {
    const hasWorkout = workouts.some((w) => w.workout_date === checkDate);
    if (hasWorkout) {
      currentStreak++;
      checkDate = format(addDays(zonedNow, -(i + 1)), 'yyyy-MM-dd');
    } else {
      break;
    }
  }

  return {
    totalWorkouts,
    thisWeekWorkouts,
    currentStreak,
    avgDuration,
  };
}
