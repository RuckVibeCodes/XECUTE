import type { WorkoutTemplate, WorkoutSplit, TrainingLocation } from '@/lib/types';
import {
  UPPER_LOWER_TEMPLATES,
  UPPER_A_GYM,
  UPPER_B_GYM,
  LOWER_A_GYM,
  LOWER_B_GYM,
  UPPER_A_HOME,
  UPPER_B_HOME,
  LOWER_A_HOME,
  LOWER_B_HOME,
  CARDIO_LISS,
  CARDIO_HIIT,
  ACTIVE_RECOVERY,
} from './upper-lower';

// Re-export for direct access
export * from './upper-lower';

// All workout templates indexed by ID
export const ALL_TEMPLATES: Record<string, WorkoutTemplate> = {
  // Gym Upper/Lower
  [UPPER_A_GYM.id]: UPPER_A_GYM,
  [UPPER_B_GYM.id]: UPPER_B_GYM,
  [LOWER_A_GYM.id]: LOWER_A_GYM,
  [LOWER_B_GYM.id]: LOWER_B_GYM,
  // Home Upper/Lower
  [UPPER_A_HOME.id]: UPPER_A_HOME,
  [UPPER_B_HOME.id]: UPPER_B_HOME,
  [LOWER_A_HOME.id]: LOWER_A_HOME,
  [LOWER_B_HOME.id]: LOWER_B_HOME,
  // Cardio
  [CARDIO_LISS.id]: CARDIO_LISS,
  [CARDIO_HIIT.id]: CARDIO_HIIT,
  // Recovery
  [ACTIVE_RECOVERY.id]: ACTIVE_RECOVERY,
};

// Get template by ID
export function getWorkoutTemplateById(id: string): WorkoutTemplate | undefined {
  return ALL_TEMPLATES[id];
}

// Get recommended split based on days per week
export function getRecommendedSplit(liftingDays: number): WorkoutSplit {
  switch (liftingDays) {
    case 2:
      return 'full_body';
    case 3:
      return 'ppl'; // Push/Pull/Legs
    case 4:
      return 'upper_lower';
    case 5:
    case 6:
      return 'ppl'; // PPL with frequency
    default:
      return 'upper_lower';
  }
}

// Weekly workout configurations
interface WeeklyWorkoutConfig {
  priority: WorkoutTemplate[];
  cardio: WorkoutTemplate[];
  recovery: WorkoutTemplate[];
}

// Get weekly workout templates based on preferences
export function getWeeklyWorkouts(
  liftingDays: number,
  cardioDays: number,
  location: TrainingLocation
): WeeklyWorkoutConfig {
  const isGym = location === 'gym' || location === 'both';
  const templates = isGym ? UPPER_LOWER_TEMPLATES.gym : UPPER_LOWER_TEMPLATES.home;

  // Build priority workouts based on lifting days
  let priority: WorkoutTemplate[] = [];

  switch (liftingDays) {
    case 2:
      // Full body - use Upper A and Lower A as full body approximations
      priority = [templates.upperA, templates.lowerA];
      break;
    case 3:
      // 3-day rotation
      priority = [templates.upperA, templates.lowerA, templates.upperB];
      break;
    case 4:
      // Standard upper/lower
      priority = [
        templates.upperA,
        templates.lowerA,
        templates.upperB,
        templates.lowerB,
      ];
      break;
    case 5:
      // 5-day upper/lower with extra session
      priority = [
        templates.upperA,
        templates.lowerA,
        templates.upperB,
        templates.lowerB,
        templates.upperA, // Repeat upper A
      ];
      break;
    case 6:
      // 6-day PPL style (using upper/lower as proxy)
      priority = [
        templates.upperA,
        templates.lowerA,
        templates.upperB,
        templates.lowerB,
        templates.upperA,
        templates.lowerA,
      ];
      break;
    default:
      priority = [
        templates.upperA,
        templates.lowerA,
        templates.upperB,
        templates.lowerB,
      ];
  }

  // Build cardio workouts
  const cardio: WorkoutTemplate[] = [];
  for (let i = 0; i < cardioDays; i++) {
    // Alternate between LISS and HIIT
    cardio.push(i % 2 === 0 ? CARDIO_LISS : CARDIO_HIIT);
  }

  // Always include active recovery
  const recovery = [ACTIVE_RECOVERY];

  return {
    priority,
    cardio,
    recovery,
  };
}

// Get workout summary for display
export function getWorkoutSummary(liftingDays: number, cardioDays: number): string {
  const totalDays = liftingDays + cardioDays;
  const restDays = 7 - totalDays;

  const parts: string[] = [];
  parts.push(`${liftingDays} lifting`);
  if (cardioDays > 0) {
    parts.push(`${cardioDays} cardio`);
  }
  if (restDays > 0) {
    parts.push(`${restDays} rest`);
  }

  return parts.join(', ');
}

// Split display names
export const SPLIT_NAMES: Record<WorkoutSplit, string> = {
  full_body: 'Full Body',
  upper_lower: 'Upper/Lower',
  ppl: 'Push/Pull/Legs',
  bro_split: 'Bro Split',
};

// Get split description
export function getSplitDescription(split: WorkoutSplit): string {
  switch (split) {
    case 'full_body':
      return 'Train your entire body each session. Great for beginners or 2-3 days/week.';
    case 'upper_lower':
      return 'Alternate between upper and lower body. Ideal for 4 days/week.';
    case 'ppl':
      return 'Push muscles, pull muscles, then legs. Works well for 3 or 6 days/week.';
    case 'bro_split':
      return 'One muscle group per day. Traditional bodybuilding approach.';
  }
}
