import type { WorkoutTemplate, WorkoutExercise } from '@/lib/types';

// =============================================
// UPPER/LOWER 4-DAY SPLIT
// For users who train 4 days per week
// =============================================

// Helper to create exercise with defaults
function exercise(
  exerciseId: string,
  sets: number,
  reps: string,
  options?: Partial<Pick<WorkoutExercise, 'restSeconds' | 'targetRPE' | 'notes' | 'alternatives'>>
): WorkoutExercise {
  return {
    exerciseId,
    sets,
    reps,
    restSeconds: options?.restSeconds ?? 90,
    targetRPE: options?.targetRPE ?? 8,
    notes: options?.notes,
    alternatives: options?.alternatives,
  };
}

// =============================================
// UPPER A - Push Focus
// =============================================
export const UPPER_A_GYM: WorkoutTemplate = {
  id: 'upper-a-gym',
  name: 'Upper A - Push Focus',
  type: 'strength_priority',
  estimatedMinutes: 50,
  equipmentRequired: ['barbell', 'dumbbell', 'cable'],
  exercises: [
    // Compound Push
    exercise('Barbell_Bench_Press_-_Medium_Grip', 4, '6-8', {
      restSeconds: 180,
      targetRPE: 8,
      notes: 'Main pressing movement. Control the descent.',
      alternatives: ['Dumbbell_Bench_Press', 'Incline_Barbell_Bench_Press'],
    }),
    // Incline
    exercise('Incline_Dumbbell_Press', 3, '8-10', {
      restSeconds: 120,
      targetRPE: 8,
      alternatives: ['Barbell_Incline_Bench_Press_-_Medium_Grip', 'Low_Cable_Crossover'],
    }),
    // Shoulder Press
    exercise('Seated_Dumbbell_Press', 3, '8-10', {
      restSeconds: 120,
      targetRPE: 8,
      alternatives: ['Standing_Military_Press', 'Arnold_Dumbbell_Press'],
    }),
    // Lateral Work
    exercise('Side_Lateral_Raise', 3, '12-15', {
      restSeconds: 60,
      targetRPE: 7,
      alternatives: ['Cable_Lateral_Raise', 'Dumbbell_Lateral_Raise'],
    }),
    // Tricep Compound
    exercise('Triceps_Pushdown', 3, '10-12', {
      restSeconds: 60,
      targetRPE: 8,
      alternatives: ['Triceps_Pushdown_-_Rope_Attachment', 'Close-Grip_Barbell_Bench_Press'],
    }),
    // Pull (balance)
    exercise('Face_Pull', 3, '15-20', {
      restSeconds: 60,
      targetRPE: 7,
      notes: 'Keep elbows high. Focus on rear delts.',
      alternatives: ['Rear_Delt_Fly', 'Reverse_Flyes'],
    }),
  ],
};

// =============================================
// UPPER B - Pull Focus
// =============================================
export const UPPER_B_GYM: WorkoutTemplate = {
  id: 'upper-b-gym',
  name: 'Upper B - Pull Focus',
  type: 'strength_priority',
  estimatedMinutes: 50,
  equipmentRequired: ['barbell', 'dumbbell', 'cable'],
  exercises: [
    // Compound Pull
    exercise('Bent_Over_Barbell_Row', 4, '6-8', {
      restSeconds: 180,
      targetRPE: 8,
      notes: 'Keep back flat. Pull to lower chest.',
      alternatives: ['Pendlay_Row', 'T-Bar_Row'],
    }),
    // Lat Focus
    exercise('Wide-Grip_Lat_Pulldown', 3, '8-10', {
      restSeconds: 120,
      targetRPE: 8,
      alternatives: ['Pullups', 'Close-Grip_Front_Lat_Pulldown'],
    }),
    // Single Arm Row
    exercise('One-Arm_Dumbbell_Row', 3, '10-12', {
      restSeconds: 90,
      targetRPE: 8,
      alternatives: ['Seated_Cable_Rows', 'Chest_Supported_Row'],
    }),
    // Bicep Compound
    exercise('Barbell_Curl', 3, '8-10', {
      restSeconds: 90,
      targetRPE: 8,
      alternatives: ['EZ-Bar_Curl', 'Cable_Curl'],
    }),
    // Bicep Isolation
    exercise('Hammer_Curls', 3, '10-12', {
      restSeconds: 60,
      targetRPE: 8,
      alternatives: ['Incline_Dumbbell_Curl', 'Concentration_Curls'],
    }),
    // Rear Delts
    exercise('Face_Pull', 3, '15-20', {
      restSeconds: 60,
      targetRPE: 7,
      alternatives: ['Rear_Delt_Fly', 'Reverse_Flyes'],
    }),
  ],
};

// =============================================
// LOWER A - Quad Focus
// =============================================
export const LOWER_A_GYM: WorkoutTemplate = {
  id: 'lower-a-gym',
  name: 'Lower A - Quad Focus',
  type: 'strength_priority',
  estimatedMinutes: 55,
  equipmentRequired: ['barbell', 'machine', 'dumbbell'],
  exercises: [
    // Main Squat
    exercise('Barbell_Squat', 4, '5-7', {
      restSeconds: 180,
      targetRPE: 8,
      notes: 'Brace hard. Depth to parallel or below.',
      alternatives: ['Barbell_Full_Squat', 'Front_Barbell_Squat'],
    }),
    // Leg Press
    exercise('Leg_Press', 3, '10-12', {
      restSeconds: 120,
      targetRPE: 8,
      alternatives: ['Hack_Squat', 'Smith_Machine_Squat'],
    }),
    // Unilateral
    exercise('Walking_Lunge', 3, '10-12 each', {
      restSeconds: 90,
      targetRPE: 7,
      alternatives: ['Barbell_Lunge', 'Bulgarian_Split_Squat'],
    }),
    // Leg Extension
    exercise('Leg_Extensions', 3, '12-15', {
      restSeconds: 60,
      targetRPE: 8,
      alternatives: ['Sissy_Squat'],
    }),
    // Hamstring
    exercise('Lying_Leg_Curls', 3, '10-12', {
      restSeconds: 60,
      targetRPE: 8,
      alternatives: ['Seated_Leg_Curl', 'Standing_Leg_Curl'],
    }),
    // Calves
    exercise('Standing_Calf_Raises', 4, '12-15', {
      restSeconds: 60,
      targetRPE: 8,
      alternatives: ['Seated_Calf_Raise', 'Calf_Press_On_The_Leg_Press_Machine'],
    }),
  ],
};

// =============================================
// LOWER B - Hamstring/Glute Focus
// =============================================
export const LOWER_B_GYM: WorkoutTemplate = {
  id: 'lower-b-gym',
  name: 'Lower B - Hamstring Focus',
  type: 'strength_priority',
  estimatedMinutes: 55,
  equipmentRequired: ['barbell', 'machine', 'dumbbell'],
  exercises: [
    // Main Hinge
    exercise('Romanian_Deadlift', 4, '6-8', {
      restSeconds: 180,
      targetRPE: 8,
      notes: 'Keep bar close. Feel the stretch in hamstrings.',
      alternatives: ['Stiff-Legged_Deadlift', 'Sumo_Deadlift'],
    }),
    // Hip Thrust
    exercise('Barbell_Hip_Thrust', 3, '8-10', {
      restSeconds: 120,
      targetRPE: 8,
      alternatives: ['Glute_Bridge', 'Hip_Extension_With_Bands'],
    }),
    // Squat Variation
    exercise('Goblet_Squat', 3, '10-12', {
      restSeconds: 90,
      targetRPE: 7,
      alternatives: ['Dumbbell_Squat', 'Sumo_Squat'],
    }),
    // Leg Curl
    exercise('Seated_Leg_Curl', 3, '10-12', {
      restSeconds: 60,
      targetRPE: 8,
      alternatives: ['Lying_Leg_Curls', 'Standing_Leg_Curl'],
    }),
    // Glute Isolation
    exercise('Cable_Kickback', 3, '12-15 each', {
      restSeconds: 60,
      targetRPE: 7,
      alternatives: ['Glute_Kickback'],
    }),
    // Calves
    exercise('Seated_Calf_Raise', 4, '12-15', {
      restSeconds: 60,
      targetRPE: 8,
      alternatives: ['Standing_Calf_Raises', 'Calf_Press_On_The_Leg_Press_Machine'],
    }),
  ],
};

// =============================================
// HOME VARIANTS (using dumbbells and bodyweight)
// =============================================

export const UPPER_A_HOME: WorkoutTemplate = {
  id: 'upper-a-home',
  name: 'Upper A - Push Focus',
  type: 'strength_priority',
  estimatedMinutes: 45,
  equipmentRequired: ['dumbbell', 'body only', 'bands'],
  exercises: [
    exercise('Dumbbell_Bench_Press', 4, '8-10', {
      restSeconds: 120,
      targetRPE: 8,
      alternatives: ['Push-Ups', 'Floor_Press'],
    }),
    exercise('Incline_Dumbbell_Press', 3, '10-12', {
      restSeconds: 90,
      targetRPE: 8,
      alternatives: ['Incline_Push-Up', 'Push-Ups_With_Feet_Elevated'],
    }),
    exercise('Dumbbell_Shoulder_Press', 3, '10-12', {
      restSeconds: 90,
      targetRPE: 8,
      alternatives: ['Arnold_Dumbbell_Press', 'Pike_Push-Ups'],
    }),
    exercise('Side_Lateral_Raise', 3, '12-15', {
      restSeconds: 60,
      targetRPE: 7,
    }),
    exercise('Lying_Triceps_Press', 3, '10-12', {
      restSeconds: 60,
      targetRPE: 8,
      alternatives: ['Diamond_Push-Ups', 'Tricep_Dips'],
    }),
    exercise('Bent_Over_Dumbbell_Reverse_Fly', 3, '12-15', {
      restSeconds: 60,
      targetRPE: 7,
    }),
  ],
};

export const UPPER_B_HOME: WorkoutTemplate = {
  id: 'upper-b-home',
  name: 'Upper B - Pull Focus',
  type: 'strength_priority',
  estimatedMinutes: 45,
  equipmentRequired: ['dumbbell', 'body only', 'bands'],
  exercises: [
    exercise('One-Arm_Dumbbell_Row', 4, '8-10', {
      restSeconds: 120,
      targetRPE: 8,
      alternatives: ['Bent_Over_Two-Dumbbell_Row'],
    }),
    exercise('Pullups', 3, 'AMRAP', {
      restSeconds: 120,
      targetRPE: 9,
      notes: 'Use band for assistance if needed.',
      alternatives: ['Inverted_Row', 'Chin-Up'],
    }),
    exercise('Bent_Over_Two-Dumbbell_Row', 3, '10-12', {
      restSeconds: 90,
      targetRPE: 8,
    }),
    exercise('Dumbbell_Bicep_Curl', 3, '10-12', {
      restSeconds: 60,
      targetRPE: 8,
    }),
    exercise('Hammer_Curls', 3, '10-12', {
      restSeconds: 60,
      targetRPE: 8,
    }),
    exercise('Bent_Over_Dumbbell_Reverse_Fly', 3, '12-15', {
      restSeconds: 60,
      targetRPE: 7,
    }),
  ],
};

export const LOWER_A_HOME: WorkoutTemplate = {
  id: 'lower-a-home',
  name: 'Lower A - Quad Focus',
  type: 'strength_priority',
  estimatedMinutes: 45,
  equipmentRequired: ['dumbbell', 'body only'],
  exercises: [
    exercise('Goblet_Squat', 4, '10-12', {
      restSeconds: 120,
      targetRPE: 8,
      alternatives: ['Dumbbell_Squat', 'Bodyweight_Squat'],
    }),
    exercise('Dumbbell_Lunges', 3, '10-12 each', {
      restSeconds: 90,
      targetRPE: 8,
      alternatives: ['Walking_Lunge', 'Reverse_Lunge'],
    }),
    exercise('Bulgarian_Split_Squat', 3, '8-10 each', {
      restSeconds: 90,
      targetRPE: 8,
      notes: 'Rear foot elevated on bench/chair.',
    }),
    exercise('Step-Up', 3, '10-12 each', {
      restSeconds: 60,
      targetRPE: 7,
    }),
    exercise('Dumbbell_Stiff_Leg_Deadlift', 3, '10-12', {
      restSeconds: 90,
      targetRPE: 8,
    }),
    exercise('Calf_Raise_On_A_Dumbbell', 4, '15-20', {
      restSeconds: 60,
      targetRPE: 8,
    }),
  ],
};

export const LOWER_B_HOME: WorkoutTemplate = {
  id: 'lower-b-home',
  name: 'Lower B - Hamstring Focus',
  type: 'strength_priority',
  estimatedMinutes: 45,
  equipmentRequired: ['dumbbell', 'body only'],
  exercises: [
    exercise('Dumbbell_Stiff_Leg_Deadlift', 4, '8-10', {
      restSeconds: 120,
      targetRPE: 8,
      alternatives: ['Single_Leg_Deadlift'],
    }),
    exercise('Glute_Bridge', 3, '12-15', {
      restSeconds: 90,
      targetRPE: 8,
      notes: 'Hold dumbbell on hips for resistance.',
    }),
    exercise('Sumo_Squat', 3, '12-15', {
      restSeconds: 90,
      targetRPE: 8,
    }),
    exercise('Single_Leg_Deadlift', 3, '10-12 each', {
      restSeconds: 60,
      targetRPE: 7,
    }),
    exercise('Floor_Glute-Ham_Raise', 3, '8-12', {
      restSeconds: 90,
      targetRPE: 8,
      notes: 'Anchor feet under furniture.',
      alternatives: ['Lying_Leg_Curls'],
    }),
    exercise('Calf_Raise_On_A_Dumbbell', 4, '15-20', {
      restSeconds: 60,
      targetRPE: 8,
    }),
  ],
};

// =============================================
// CARDIO TEMPLATES
// =============================================

export const CARDIO_LISS: WorkoutTemplate = {
  id: 'cardio-liss',
  name: 'LISS Cardio',
  type: 'cardio_liss',
  estimatedMinutes: 30,
  equipmentRequired: [],
  exercises: [
    {
      exerciseId: 'walking',
      sets: 1,
      reps: '30 min',
      restSeconds: 0,
      targetRPE: 5,
      notes: 'Walk at a brisk pace. Heart rate zone 2 (can hold conversation).',
    },
  ],
};

export const CARDIO_HIIT: WorkoutTemplate = {
  id: 'cardio-hiit',
  name: 'HIIT Intervals',
  type: 'cardio_hiit',
  estimatedMinutes: 20,
  equipmentRequired: ['body only'],
  exercises: [
    {
      exerciseId: 'jumping_jacks',
      sets: 4,
      reps: '30s on / 30s off',
      restSeconds: 30,
      targetRPE: 8,
    },
    {
      exerciseId: 'burpees',
      sets: 4,
      reps: '30s on / 30s off',
      restSeconds: 30,
      targetRPE: 9,
    },
    {
      exerciseId: 'mountain_climbers',
      sets: 4,
      reps: '30s on / 30s off',
      restSeconds: 30,
      targetRPE: 8,
    },
    {
      exerciseId: 'high_knees',
      sets: 4,
      reps: '30s on / 30s off',
      restSeconds: 30,
      targetRPE: 8,
    },
  ],
};

// =============================================
// ACTIVE RECOVERY
// =============================================

export const ACTIVE_RECOVERY: WorkoutTemplate = {
  id: 'active-recovery',
  name: 'Active Recovery',
  type: 'active_recovery',
  estimatedMinutes: 20,
  equipmentRequired: ['foam roll', 'body only'],
  exercises: [
    {
      exerciseId: 'foam_roll_quads',
      sets: 1,
      reps: '60s each leg',
      restSeconds: 0,
      targetRPE: 5,
    },
    {
      exerciseId: 'foam_roll_hamstrings',
      sets: 1,
      reps: '60s each leg',
      restSeconds: 0,
      targetRPE: 5,
    },
    {
      exerciseId: 'cat_cow',
      sets: 2,
      reps: '10 each',
      restSeconds: 0,
      targetRPE: 4,
    },
    {
      exerciseId: 'worlds_greatest_stretch',
      sets: 2,
      reps: '5 each side',
      restSeconds: 0,
      targetRPE: 5,
    },
    {
      exerciseId: 'walking',
      sets: 1,
      reps: '15 min',
      restSeconds: 0,
      targetRPE: 4,
      notes: 'Light walk to promote blood flow.',
    },
  ],
};

// Export all templates
export const UPPER_LOWER_TEMPLATES = {
  gym: {
    upperA: UPPER_A_GYM,
    upperB: UPPER_B_GYM,
    lowerA: LOWER_A_GYM,
    lowerB: LOWER_B_GYM,
  },
  home: {
    upperA: UPPER_A_HOME,
    upperB: UPPER_B_HOME,
    lowerA: LOWER_A_HOME,
    lowerB: LOWER_B_HOME,
  },
  cardio: {
    liss: CARDIO_LISS,
    hiit: CARDIO_HIIT,
  },
  recovery: ACTIVE_RECOVERY,
};
