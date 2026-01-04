/**
 * Dynamic Workout Generator
 *
 * Generates fresh weekly workouts using MuscleWiki's 1700+ exercise database.
 *
 * Philosophy (inspired by Ladder):
 * - New workout every week keeps things fresh
 * - Core compound movements stay consistent for progress tracking
 * - Accessory exercises rotate for variety and balanced development
 * - Intelligent selection based on equipment, difficulty, and muscle targeting
 */

import { fetchExercises, MuscleWikiExercise, MUSCLE_GROUPS, EQUIPMENT_CATEGORIES } from './exercises/musclewiki-api';

export type WorkoutFocus = 'upper' | 'lower' | 'push' | 'pull' | 'full_body' | 'legs';
export type EquipmentLevel = 'gym' | 'home_full' | 'home_basic' | 'bodyweight';

interface WorkoutConfig {
  focus: WorkoutFocus;
  equipment: EquipmentLevel;
  weekNumber: number; // Used for rotation seed
  difficultyLevel: 'beginner' | 'intermediate' | 'advanced';
}

export interface GeneratedExercise {
  exercise: MuscleWikiExercise;
  sets: number;
  reps: string;
  restSeconds: number;
  isCore: boolean; // Core movements tracked for progressive overload
  targetRPE: number;
}

interface GeneratedWorkout {
  id: string;
  name: string;
  focus: WorkoutFocus;
  exercises: GeneratedExercise[];
  estimatedMinutes: number;
  weekNumber: number;
}

/**
 * Core movements that stay consistent for progress tracking
 * These exercises will always be included (or close alternatives)
 */
const CORE_MOVEMENTS: Record<WorkoutFocus, string[]> = {
  upper: ['bench press', 'row', 'overhead press', 'pull'],
  lower: ['squat', 'deadlift', 'lunge', 'leg press'],
  push: ['bench press', 'overhead press', 'dip', 'fly'],
  pull: ['row', 'pulldown', 'pull up', 'curl'],
  full_body: ['squat', 'bench press', 'deadlift', 'row'],
  legs: ['squat', 'romanian deadlift', 'leg press', 'leg curl'],
};

/**
 * Accessory muscle groups for each focus that rotate
 */
const ACCESSORY_TARGETS: Record<WorkoutFocus, string[]> = {
  upper: ['biceps', 'triceps', 'shoulders', 'chest', 'back'],
  lower: ['glutes', 'hamstrings', 'quadriceps', 'calves', 'abs'],
  push: ['triceps', 'shoulders', 'chest'],
  pull: ['biceps', 'back', 'forearms', 'rear deltoid'],
  full_body: ['abs', 'shoulders', 'biceps', 'triceps'],
  legs: ['glutes', 'calves', 'adductors', 'abductors'],
};

/**
 * Get equipment filter based on user's available equipment
 * Returns MuscleWiki category names (capitalized)
 */
function getEquipmentFilter(level: EquipmentLevel): string[] {
  switch (level) {
    case 'gym':
      return [...EQUIPMENT_CATEGORIES.gym]; // Barbell, Cable, Machine, etc.
    case 'home_full':
      // Home gym with barbell, rack, dumbbells (no cables/machines)
      return ['Barbell', 'Dumbbell', 'Kettlebell', 'Bodyweight', 'EZ Bar'];
    case 'home_basic':
      return [...EQUIPMENT_CATEGORIES.home]; // Dumbbell, Kettlebell, Resistance Band, Bodyweight
    case 'bodyweight':
      return [...EQUIPMENT_CATEGORIES.bodyweight]; // Bodyweight only
  }
}

/**
 * Deterministic shuffle based on week number for consistent variety
 */
function seededShuffle<T>(array: T[], seed: number): T[] {
  const shuffled = [...array];
  let currentIndex = shuffled.length;
  let random = seed;

  while (currentIndex > 0) {
    // Simple seeded random
    random = (random * 9301 + 49297) % 233280;
    const randomIndex = Math.floor((random / 233280) * currentIndex);
    currentIndex--;

    [shuffled[currentIndex], shuffled[randomIndex]] = [
      shuffled[randomIndex],
      shuffled[currentIndex],
    ];
  }

  return shuffled;
}

/**
 * Find exercises matching a core movement pattern
 */
async function findCoreExercises(
  pattern: string,
  equipment: string[],
  difficulty: string
): Promise<MuscleWikiExercise[]> {
  try {
    const exercises = await fetchExercises({ name: pattern });
    console.log(`[MuscleWiki] Found ${exercises.length} exercises for "${pattern}"`);

    const filtered = exercises.filter((e) => {
      // MuscleWiki category is the equipment type (Barbell, Dumbbell, etc.)
      const exerciseEquipment = e.category || e.equipment || '';
      const matchesEquipment = equipment.some(eq =>
        exerciseEquipment.toLowerCase() === eq.toLowerCase()
      );
      const matchesDifficulty = difficulty === 'beginner'
        ? e.difficulty?.toLowerCase() !== 'advanced'
        : true;

      return matchesEquipment && matchesDifficulty;
    });

    console.log(`[MuscleWiki] Filtered to ${filtered.length} exercises matching equipment: ${equipment.join(', ')}`);
    return filtered;
  } catch (error) {
    console.error(`[MuscleWiki] Error finding exercises for "${pattern}":`, error);
    return [];
  }
}

/**
 * Find accessory exercises for a muscle group
 */
async function findAccessoryExercises(
  muscle: string,
  equipment: string[],
  usedExercises: Set<number>,
  weekNumber: number
): Promise<MuscleWikiExercise[]> {
  try {
    const exercises = await fetchExercises({ target: muscle });
    console.log(`[MuscleWiki] Found ${exercises.length} exercises for muscle "${muscle}"`);

    const filtered = exercises.filter((e) => {
      if (usedExercises.has(e.id)) return false;

      // MuscleWiki category is the equipment type
      const exerciseEquipment = e.category || e.equipment || '';
      return equipment.some(eq =>
        exerciseEquipment.toLowerCase() === eq.toLowerCase()
      );
    });

    console.log(`[MuscleWiki] Filtered to ${filtered.length} accessory exercises matching equipment`);

    // Shuffle based on week for variety
    return seededShuffle(filtered, weekNumber);
  } catch (error) {
    console.error(`[MuscleWiki] Error finding accessory exercises for "${muscle}":`, error);
    return [];
  }
}

/**
 * Generate a complete workout for a given focus and week
 */
export async function generateWorkout(config: WorkoutConfig): Promise<GeneratedWorkout> {
  const { focus, equipment, weekNumber, difficultyLevel } = config;
  const equipmentFilter = getEquipmentFilter(equipment);
  const usedExercises = new Set<number>();
  const exercises: GeneratedExercise[] = [];

  // 1. Add core movements (2-3 exercises)
  const corePatterns = CORE_MOVEMENTS[focus];
  for (const pattern of corePatterns.slice(0, 3)) {
    const coreOptions = await findCoreExercises(pattern, equipmentFilter, difficultyLevel);
    if (coreOptions.length > 0) {
      // Pick consistently for progress tracking, but rotate slightly each month
      const monthRotation = Math.floor(weekNumber / 4);
      const selectedIdx = monthRotation % coreOptions.length;
      const selected = coreOptions[selectedIdx];

      if (!usedExercises.has(selected.id)) {
        usedExercises.add(selected.id);
        exercises.push({
          exercise: selected,
          sets: difficultyLevel === 'beginner' ? 3 : 4,
          reps: focus === 'lower' ? '6-8' : '8-10',
          restSeconds: 120,
          isCore: true,
          targetRPE: 8,
        });
      }
    }
  }

  // 2. Add accessory exercises (3-4 exercises, rotated weekly)
  const accessoryTargets = seededShuffle(ACCESSORY_TARGETS[focus], weekNumber);
  for (const target of accessoryTargets.slice(0, 4)) {
    const muscleVariants = MUSCLE_GROUPS[target as keyof typeof MUSCLE_GROUPS] || [target];

    for (const muscle of muscleVariants) {
      const accessoryOptions = await findAccessoryExercises(
        muscle,
        equipmentFilter,
        usedExercises,
        weekNumber
      );

      if (accessoryOptions.length > 0) {
        const selected = accessoryOptions[0]; // Already shuffled by week
        usedExercises.add(selected.id);
        exercises.push({
          exercise: selected,
          sets: 3,
          reps: '10-12',
          restSeconds: 60,
          isCore: false,
          targetRPE: 7,
        });
        break; // One exercise per target
      }
    }

    if (exercises.length >= 7) break; // Cap at 7 exercises
  }

  // 3. Calculate estimated time
  const totalSets = exercises.reduce((sum, e) => sum + e.sets, 0);
  const avgTimePerSet = 1.5; // minutes including rest
  const estimatedMinutes = Math.round(totalSets * avgTimePerSet + 5); // +5 for warmup

  // 4. Generate workout name
  const workoutNames: Record<WorkoutFocus, string[]> = {
    upper: ['Upper Power', 'Upper Strength', 'Upper Body Blast', 'Upper Day'],
    lower: ['Lower Power', 'Leg Day', 'Lower Strength', 'Legs & Glutes'],
    push: ['Push Power', 'Chest & Shoulders', 'Push Day', 'Press Power'],
    pull: ['Pull Power', 'Back Attack', 'Pull Day', 'Row & Grow'],
    full_body: ['Full Body Power', 'Total Body', 'Full Body Blast', 'Complete Workout'],
    legs: ['Leg Day', 'Lower Body Blast', 'Legs & Glutes', 'Quad Quad'],
  };
  const nameOptions = workoutNames[focus];
  const name = nameOptions[weekNumber % nameOptions.length];

  return {
    id: `gen_${focus}_w${weekNumber}_${Date.now()}`,
    name,
    focus,
    exercises,
    estimatedMinutes,
    weekNumber,
  };
}

/**
 * Generate a full week of workouts based on preferences
 */
export async function generateWeeklyPlan(params: {
  liftingDays: number;
  equipment: EquipmentLevel;
  weekNumber: number;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
}): Promise<GeneratedWorkout[]> {
  const { liftingDays, equipment, weekNumber, difficulty } = params;
  const workouts: GeneratedWorkout[] = [];

  // Determine split based on lifting days
  let focusPattern: WorkoutFocus[];
  switch (liftingDays) {
    case 2:
      focusPattern = ['full_body', 'full_body'];
      break;
    case 3:
      focusPattern = ['push', 'pull', 'legs'];
      break;
    case 4:
      focusPattern = ['upper', 'lower', 'upper', 'lower'];
      break;
    case 5:
      focusPattern = ['push', 'pull', 'legs', 'upper', 'lower'];
      break;
    default:
      focusPattern = ['upper', 'lower', 'upper', 'lower'];
  }

  // Generate each workout
  for (let i = 0; i < focusPattern.length; i++) {
    const workout = await generateWorkout({
      focus: focusPattern[i],
      equipment,
      weekNumber: weekNumber + i, // Slight variation for each day
      difficultyLevel: difficulty,
    });
    workouts.push(workout);
  }

  return workouts;
}

/**
 * Get a preview of what exercises might be in the next week
 * (For showing users what's coming)
 */
export async function previewNextWeek(currentWeek: number): Promise<{
  coreMovements: string[];
  newAccessories: string[];
}> {
  const nextWeek = currentWeek + 1;

  // Just return a sample based on rotation
  const coreMovements = ['Barbell Bench Press', 'Barbell Row', 'Squat', 'Romanian Deadlift'];
  const accessories = [
    'Dumbbell Lateral Raise',
    'Cable Face Pull',
    'Incline Dumbbell Curl',
    'Tricep Pushdown',
    'Leg Curl',
  ];

  // Rotate accessories based on week
  const shuffledAccessories = seededShuffle(accessories, nextWeek);

  return {
    coreMovements,
    newAccessories: shuffledAccessories.slice(0, 3),
  };
}
