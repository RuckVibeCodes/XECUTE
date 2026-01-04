import { MacroInputs, CalculatedMacros, ActivityLevel, GoalRate, GoalType } from './types';

// =============================================
// CONSTANTS
// =============================================

// Activity multipliers for TDEE calculation
const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,    // Little or no exercise, desk job
  light: 1.375,      // Light exercise 1-3 days/week
  moderate: 1.55,    // Moderate exercise 3-5 days/week
  high: 1.725,       // Hard exercise 6-7 days/week
};

// Goal type multipliers (percentage of TDEE to consume)
const GOAL_MULTIPLIERS: Record<GoalType, Record<GoalRate, number>> = {
  cut: {
    standard: 0.80,    // 20% deficit (~0.75% body weight loss per week)
    aggressive: 0.75,  // 25% deficit (~1% body weight loss per week)
  },
  recomp: {
    standard: 1.00,    // Maintenance calories
    aggressive: 0.95,  // Slight deficit (-5%)
  },
  bulk: {
    standard: 1.10,    // 10% surplus (lean bulk)
    aggressive: 1.15,  // 15% surplus (full bulk)
  },
};

// Protein multipliers by goal type (g per lb of body weight)
const PROTEIN_MULTIPLIERS: Record<GoalType, number> = {
  cut: 0.95,    // High protein to preserve muscle in deficit
  recomp: 1.0,  // Even higher for recomp
  bulk: 0.90,   // Slightly lower (surplus is protein-sparing)
};

// Guardrails
const MIN_CALORIES = {
  male: 1800,
  female: 1400,
};

const PROTEIN_MIN = 140;
const PROTEIN_MAX = 260;

// Conversion constants
const LBS_TO_KG = 0.453592;
const INCHES_TO_CM = 2.54;

// =============================================
// HELPER FUNCTIONS
// =============================================

/**
 * Calculate age in years from birthdate
 */
export function calculateAgeFromBirthdate(birthdate: string): number {
  const birth = new Date(birthdate);
  const today = new Date();

  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();

  // Adjust if birthday hasn't occurred this year yet
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }

  return age;
}

/**
 * Get days until next birthday (0 if today is birthday)
 */
export function getDaysUntilBirthday(birthdate: string): number {
  const birth = new Date(birthdate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Get this year's birthday
  let nextBirthday = new Date(today.getFullYear(), birth.getMonth(), birth.getDate());

  // If birthday has passed this year, use next year
  if (nextBirthday < today) {
    nextBirthday = new Date(today.getFullYear() + 1, birth.getMonth(), birth.getDate());
  }

  const diffTime = nextBirthday.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * Check if today is the user's birthday
 */
export function isBirthdayToday(birthdate: string): boolean {
  const birth = new Date(birthdate);
  const today = new Date();
  return birth.getMonth() === today.getMonth() && birth.getDate() === today.getDate();
}

/**
 * Get birthday motivation message based on proximity to birthday
 */
export function getBirthdayMessage(birthdate: string, targetWeight: number | null): { message: string; type: 'birthday' | 'countdown' | null } | null {
  const daysUntil = getDaysUntilBirthday(birthdate);

  if (daysUntil === 0) {
    return {
      message: "🎂 Happy Birthday! You've been putting in the work. Celebrate your progress today!",
      type: 'birthday',
    };
  }

  // Birthday countdown messages for goal motivation
  if (daysUntil <= 7 && targetWeight) {
    return {
      message: `🎂 ${daysUntil} day${daysUntil === 1 ? '' : 's'} until your birthday! Keep pushing—you're so close.`,
      type: 'countdown',
    };
  }

  if (daysUntil <= 14 && targetWeight) {
    return {
      message: `🎂 2 weeks until your birthday! Stay locked in and make it count.`,
      type: 'countdown',
    };
  }

  if (daysUntil <= 30 && targetWeight) {
    return {
      message: `🎂 Your birthday is in ${daysUntil} days. Imagine how you'll feel walking in at your best.`,
      type: 'countdown',
    };
  }

  return null;
}

/**
 * Round to nearest 5
 */
function roundToNearest5(value: number): number {
  return Math.round(value / 5) * 5;
}

/**
 * Estimate height from weight when height is not provided
 * Uses average height-weight relationship (less accurate)
 * Returns estimated height in inches
 */
function estimateHeightFromWeight(weight_lbs: number, sex: 'male' | 'female'): number {
  // Very rough estimation based on average BMI of 25
  // BMI = weight_kg / (height_m)^2
  // Rearranged: height_m = sqrt(weight_kg / BMI)
  const weight_kg = weight_lbs * LBS_TO_KG;
  const assumedBMI = sex === 'male' ? 25 : 24;
  const height_m = Math.sqrt(weight_kg / assumedBMI);
  const height_inches = height_m * 39.3701;

  // Clamp to reasonable range (4'10" to 6'6")
  return Math.min(Math.max(height_inches, 58), 78);
}

/**
 * Calculate BMR using Mifflin-St Jeor equation
 * Male: (10 x weight_kg) + (6.25 x height_cm) - (5 x age) + 5
 * Female: (10 x weight_kg) + (6.25 x height_cm) - (5 x age) - 161
 */
function calculateBMR(
  sex: 'male' | 'female',
  weight_kg: number,
  height_cm: number,
  age: number
): number {
  const base = (10 * weight_kg) + (6.25 * height_cm) - (5 * age);
  return sex === 'male' ? base + 5 : base - 161;
}

// =============================================
// MAIN CALCULATION FUNCTION
// =============================================

/**
 * Calculate personalized macros based on user profile
 */
export function calculateMacros(inputs: MacroInputs): CalculatedMacros {
  const {
    sex,
    weight_lbs,
    height_inches: providedHeight,
    age,
    activity_level,
    goal_rate,
    goal_type = 'cut', // Default to cut for backwards compatibility
    target_weight_lbs
  } = inputs;

  // Determine height (use provided or estimate)
  const heightEstimated = !providedHeight;
  const height_inches = providedHeight || estimateHeightFromWeight(weight_lbs, sex);

  // Convert units
  const weight_kg = weight_lbs * LBS_TO_KG;
  const height_cm = height_inches * INCHES_TO_CM;

  // Step 1: Calculate BMR
  const bmr = calculateBMR(sex, weight_kg, height_cm, age);

  // Step 2: Calculate TDEE
  const activityMultiplier = ACTIVITY_MULTIPLIERS[activity_level];
  const tdee = bmr * activityMultiplier;

  // Step 3: Calculate calorie target based on goal type
  const goalMultiplier = GOAL_MULTIPLIERS[goal_type][goal_rate];
  const deficitPercentage = Math.round((1 - goalMultiplier) * 100); // Negative for surplus
  let calories = Math.round(tdee * goalMultiplier);

  // Apply minimum calorie guardrail (only for deficit goals)
  const minCal = MIN_CALORIES[sex];
  if (goal_type === 'cut' && calories < minCal) {
    calories = minCal;
  }

  // Step 4: Calculate protein target based on goal type
  // Use target weight if provided, otherwise current weight
  const proteinWeight = target_weight_lbs ?? weight_lbs;
  const proteinMultiplier = PROTEIN_MULTIPLIERS[goal_type];
  let protein = Math.round(proteinWeight * proteinMultiplier);

  // Apply protein guardrails
  if (protein < PROTEIN_MIN) protein = PROTEIN_MIN;
  if (protein > PROTEIN_MAX) protein = PROTEIN_MAX;

  // Step 5: Calculate fat target
  const fatWeight = target_weight_lbs ?? weight_lbs;
  let fat = Math.round(fatWeight * 0.35);

  // Step 6: Calculate carbs from remaining calories
  // Protein = 4 cal/g, Fat = 9 cal/g, Carbs = 4 cal/g
  const proteinCalories = protein * 4;
  const fatCalories = fat * 9;
  const remainingCalories = calories - proteinCalories - fatCalories;
  let carbs = Math.max(0, Math.round(remainingCalories / 4));

  // Round all macros to nearest 5
  calories = roundToNearest5(calories);
  protein = roundToNearest5(protein);
  carbs = roundToNearest5(carbs);
  fat = roundToNearest5(fat);

  return {
    calories,
    protein,
    carbs,
    fat,
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    deficitPercentage,
    heightEstimated,
  };
}

// =============================================
// DISPLAY LABELS
// =============================================

/**
 * Activity level display labels
 */
export const ACTIVITY_LEVEL_LABELS: Record<ActivityLevel, { label: string; description: string }> = {
  sedentary: {
    label: 'Sedentary',
    description: 'Desk job, little to no exercise',
  },
  light: {
    label: 'Lightly Active',
    description: '1-3 workouts per week',
  },
  moderate: {
    label: 'Moderately Active',
    description: '3-5 workouts per week',
  },
  high: {
    label: 'Very Active',
    description: '6-7 workouts per week',
  },
};

/**
 * Goal rate display labels (legacy - for backwards compatibility)
 */
export const GOAL_RATE_LABELS: Record<GoalRate, { label: string; description: string }> = {
  standard: {
    label: 'Standard',
    description: 'Sustainable pace, ~0.75% body weight per week',
  },
  aggressive: {
    label: 'Aggressive',
    description: 'Faster results, ~1% body weight per week',
  },
};

/**
 * Goal rate labels by goal type
 */
export const GOAL_RATE_LABELS_BY_TYPE: Record<GoalType, Record<GoalRate, { label: string; description: string }>> = {
  cut: {
    standard: {
      label: 'Standard',
      description: '~0.75% body weight loss per week',
    },
    aggressive: {
      label: 'Aggressive',
      description: '~1% body weight loss per week',
    },
  },
  recomp: {
    standard: {
      label: 'Standard',
      description: 'Maintenance calories',
    },
    aggressive: {
      label: 'Aggressive',
      description: 'Slight deficit (-5%)',
    },
  },
  bulk: {
    standard: {
      label: 'Lean Bulk',
      description: '+10% surplus, minimal fat gain',
    },
    aggressive: {
      label: 'Full Bulk',
      description: '+15% surplus, faster gains',
    },
  },
};

/**
 * Goal type display labels
 */
export const GOAL_TYPE_LABELS: Record<GoalType, { label: string; description: string }> = {
  cut: {
    label: 'Fat Loss',
    description: 'Lose fat while preserving muscle',
  },
  recomp: {
    label: 'Body Recomp',
    description: 'Build muscle while losing fat at maintenance',
  },
  bulk: {
    label: 'Muscle Building',
    description: 'Maximize muscle gain with calorie surplus',
  },
};
