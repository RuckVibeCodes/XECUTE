// =============================================
// PROGRAM TEMPLATE TYPES
// =============================================

export interface BnnTemplate {
  name: string;
  points: number;
  is_primary: boolean;
  must_complete_before?: string; // e.g., '09:00'
  late_warning?: string;
}

export interface DaySchedule {
  type: 'lift' | 'rest' | 'cardio';
  label: string;
}

export interface WeeklyGuidance {
  title: string;
  message: string;
  missedYesterday: string;
}

export interface ProgramTemplate {
  id: string;
  name: string;
  description: string;
  duration_weeks: number;
  goal_type?: 'cut' | 'recomp' | 'bulk';
  stepGoal?: number;
  macros: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
  schedule: {
    monday: DaySchedule;
    tuesday: DaySchedule;
    wednesday: DaySchedule;
    thursday: DaySchedule;
    friday: DaySchedule;
    saturday: DaySchedule;
    sunday: DaySchedule;
  };
  bnns: BnnTemplate[];
  rules: string[];
  weeklyGuidance: Record<number, WeeklyGuidance>;
}

// =============================================
// DATABASE TYPES
// =============================================

export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'high';
export type GoalRate = 'standard' | 'aggressive';
export type GoalType = 'cut' | 'recomp' | 'bulk';

export interface User {
  id: string;
  clerk_id: string;
  email: string;
  sex: 'male' | 'female' | 'prefer_not_to_say' | null;
  current_weight_lbs: number | null;
  target_weight_lbs: number | null;
  height_inches: number | null;
  birthdate: string | null; // ISO date string YYYY-MM-DD
  activity_level: ActivityLevel | null;
  goal_rate: GoalRate | null;
  water_goal_oz: number | null;
  timezone: string;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface Program {
  id: string;
  user_id: string;
  template_id: string;
  template_snapshot: ProgramTemplate;
  name: string;
  start_date: string;
  duration_weeks: number;
  status: 'active' | 'paused' | 'completed';
  cycle_number: number;
  parent_program_id: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface BnnDefinition {
  id: string;
  program_id: string;
  name: string;
  description: string | null;
  points: number;
  sort_order: number;
  is_primary: boolean;
  must_complete_before: string | null; // TIME as string e.g., '09:00:00'
  created_at: string;
}

export interface DailyCheckin {
  id: string;
  program_id: string;
  checkin_date: string;
  daily_score: number;
  note: string | null;
  water_oz: number;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CheckinItem {
  id: string;
  checkin_id: string;
  bnn_definition_id: string;
  completed: boolean;
  completed_at: string | null;
  was_late: boolean;
  created_at: string;
  updated_at: string;
}

// =============================================
// COMPOSITE TYPES (for UI)
// =============================================

export interface CheckinItemWithBnn extends CheckinItem {
  bnn: BnnDefinition;
}

export interface DailyCheckinWithItems extends DailyCheckin {
  items: CheckinItemWithBnn[];
}

export interface WeeklySummary {
  week_number: number;
  start_date: string;
  end_date: string;
  execution_percentage: number;
  workout_count: number;
  protein_hit_days: number;
  late_workout_count: number;
  average_score: number;
  days_completed: number;
}

// =============================================
// PHASE 2 TYPES
// =============================================

export type PhotoView = 'front' | 'side' | 'back';

export interface PhotoSession {
  id: string;
  program_id: string;
  session_date: string;
  notes: string | null;
  created_at: string;
}

export interface Photo {
  id: string;
  session_id: string;
  view: PhotoView;
  storage_path: string;
  created_at: string;
}

export interface PhotoSessionWithPhotos extends PhotoSession {
  photos: Photo[];
}

export interface Integration {
  id: string;
  user_id: string;
  provider: 'withings' | 'terra';
  access_token: string | null;
  refresh_token: string | null;
  expires_at: string | null;
  external_user_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface WeightEntry {
  id: string;
  user_id: string;
  entry_date: string;
  weight_lbs: number;
  source: 'manual' | 'withings';
  created_at: string;
}

export interface StepsEntry {
  id: string;
  user_id: string;
  entry_date: string;
  steps: number;
  source: 'manual' | 'terra';
  created_at: string;
}

export interface SleepEntry {
  id: string;
  user_id: string;
  entry_date: string;
  sleep_minutes: number;
  source: 'manual' | 'terra';
  created_at: string;
}

// =============================================
// MACRO CALCULATION TYPES
// =============================================

export interface MacroInputs {
  sex: 'male' | 'female';
  weight_lbs: number;
  height_inches?: number;
  age: number;
  activity_level: ActivityLevel;
  goal_rate: GoalRate;
  goal_type?: GoalType;
  target_weight_lbs?: number;
}

export interface CalculatedMacros {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  bmr: number;
  tdee: number;
  deficitPercentage: number;
  heightEstimated?: boolean;
}

// =============================================
// PROGRAM STATS TYPES
// =============================================

export interface ProgramStats {
  avgScore: number;
  workoutsCompleted: number;
  proteinHitDays: number;
  totalDays: number;
  cycleNumber: number;
}

// =============================================
// STREAK TYPES
// =============================================

export interface Streak {
  id: string;
  user_id: string;
  current_streak: number;
  best_streak: number;
  last_qualifying_date: string | null;
  streak_start_date: string | null;
  streak_savers_available: number;
  last_saver_used_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface StreakMilestone {
  days: number;
  name: string;
  emoji: string;
}

export const STREAK_MILESTONES: StreakMilestone[] = [
  { days: 7, name: 'One Week', emoji: '🔥' },
  { days: 14, name: 'Two Weeks', emoji: '🔥🔥' },
  { days: 30, name: 'One Month', emoji: '💪' },
  { days: 60, name: 'Two Months', emoji: '🏆' },
  { days: 90, name: 'Three Months', emoji: '👑' },
];

// =============================================
// WEIGHT TREND TYPES
// =============================================

export interface WeightTrend {
  currentTrend: number;
  weeklyChange: number;
  totalChange: number;
  ratePerWeek: number;
  projectedGoalDate: string | null;
  entries: WeightEntry[];
}

// =============================================
// ACCOUNTABILITY PARTNER TYPES
// =============================================

export type VisibilityLevel = 'score_only' | 'full_details' | 'streak_only';
export type InviteStatus = 'pending' | 'active' | 'revoked';
export type NudgeType = 'encouragement' | 'check_in' | 'celebration';

export interface PartnerInvite {
  id: string;
  user_id: string;
  invite_code: string;
  partner_name: string | null;
  partner_email: string | null;
  visibility_level: VisibilityLevel;
  status: InviteStatus;
  accepted_at: string | null;
  created_at: string;
  updated_at: string;
  expires_at: string;
}

export interface PartnerNudge {
  id: string;
  invite_id: string;
  nudge_type: NudgeType;
  message: string | null;
  sent_at: string;
}

export interface PartnerView {
  userName: string;
  todayScore: number | null;
  currentStreak: number;
  weeklyScores: { date: string; score: number }[];
  lastUpdated: string;
}

// =============================================
// BODY MEASUREMENT TYPES
// =============================================

export interface BodyMeasurement {
  id: string;
  user_id: string;
  measurement_date: string;
  waist_inches: number | null;
  source: 'manual';
  created_at: string;
}

export interface ProgressStats {
  startWeight: number | null;
  currentWeight: number | null;
  weightChange: number | null;
  startWaist: number | null;
  currentWaist: number | null;
  waistChange: number | null;
  weeklyWeightChange: number | null;
  recentWeights: { date: string; weight: number }[];
  recentWaists: { date: string; waist: number }[];
}

// =============================================
// EXERCISE & WORKOUT TYPES
// =============================================

export type ExerciseEquipment =
  | 'body only'
  | 'barbell'
  | 'dumbbell'
  | 'cable'
  | 'machine'
  | 'kettlebells'
  | 'bands'
  | 'medicine ball'
  | 'exercise ball'
  | 'foam roll'
  | 'e-z curl bar'
  | 'other'
  | null;

export type ExerciseMuscle =
  | 'abdominals'
  | 'abductors'
  | 'adductors'
  | 'biceps'
  | 'calves'
  | 'chest'
  | 'forearms'
  | 'glutes'
  | 'hamstrings'
  | 'lats'
  | 'lower back'
  | 'middle back'
  | 'neck'
  | 'quadriceps'
  | 'shoulders'
  | 'traps'
  | 'triceps';

export type ExerciseCategory =
  | 'strength'
  | 'stretching'
  | 'cardio'
  | 'plyometrics'
  | 'powerlifting'
  | 'olympic weightlifting'
  | 'strongman';

export type ExerciseForce = 'push' | 'pull' | 'static' | null;
export type ExerciseLevel = 'beginner' | 'intermediate' | 'expert';
export type ExerciseMechanic = 'compound' | 'isolation' | null;

export interface Exercise {
  id: string;
  name: string;
  force: ExerciseForce;
  level: ExerciseLevel;
  mechanic: ExerciseMechanic;
  equipment: ExerciseEquipment;
  primaryMuscles: ExerciseMuscle[];
  secondaryMuscles: ExerciseMuscle[];
  instructions: string[];
  category: ExerciseCategory;
  images: string[];
  videoUrl?: string; // Direct video URL from MuscleWiki API
}

export type WorkoutType =
  | 'strength_priority'
  | 'strength_accessory'
  | 'cardio_liss'
  | 'cardio_hiit'
  | 'active_recovery';

export type WorkoutSplit = 'full_body' | 'upper_lower' | 'ppl' | 'bro_split';
export type TrainingLocation = 'gym' | 'home' | 'both';
export type AudioCueType = 'beep' | 'voice' | 'vibrate' | 'none';

export interface WorkoutExercise {
  exerciseId: string;
  sets: number;
  reps: string; // "8-10" or "AMRAP" or "30s"
  restSeconds: number;
  targetRPE: number; // 6-10
  notes?: string;
  alternatives?: string[]; // Alternative exercise IDs
}

export interface WorkoutTemplate {
  id: string;
  name: string;
  type: WorkoutType;
  estimatedMinutes: number;
  equipmentRequired: ExerciseEquipment[];
  exercises: WorkoutExercise[];
}

export type MediaGender = 'male' | 'female';

export interface WorkoutPreferences {
  userId: string;
  liftingDaysPerWeek: number;
  cardioDaysPerWeek: number;
  equipmentAvailable: string[];
  preferredSplit: WorkoutSplit | null;
  defaultRestCompound: number;
  defaultRestIsolation: number;
  audioCueType: AudioCueType;
  mediaGender: MediaGender;
}

export interface WeeklyWorkout {
  id: string;
  userId: string;
  weekStart: string;
  workoutTemplateId: string;
  workoutType: WorkoutType;
  isPriority: boolean;
  completedAt: string | null;
}

export type CompletionType = 'quick' | 'partial' | 'full';
export type EnergyLevel = 1 | 2 | 3 | 4 | 5;

export interface CompletedWorkout {
  id: string;
  userId: string;
  workoutTemplateId: string;
  workoutDate: string;
  completionType: CompletionType;
  durationMinutes: number | null;
  startedAt: string | null;
  completedAt: string;
  notes: string | null;
  energyLevel: EnergyLevel | null;
}

export interface ExerciseSet {
  weight: number | null;
  reps: number;
  rpe: number | null;
  isPR?: boolean;
}

export interface ExerciseLog {
  id: string;
  completedWorkoutId: string;
  exerciseId: string;
  sets: ExerciseSet[];
  notes: string | null;
}

export interface ExercisePreference {
  userId: string;
  originalExerciseId: string;
  replacementExerciseId: string;
}

// RPE Reference
export const RPE_GUIDE: Record<number, { rir: number; description: string }> = {
  10: { rir: 0, description: 'Max effort, could not do another rep' },
  9: { rir: 1, description: 'Could maybe do 1 more rep' },
  8: { rir: 2, description: 'Could do 2 more reps (target for working sets)' },
  7: { rir: 3, description: 'Solid effort, 3 reps left in tank' },
  6: { rir: 4, description: 'Moderate effort, warm-up territory' },
};

// =============================================
// NUTRITION TYPES
// =============================================

export type DietType = 'none' | 'vegetarian' | 'vegan' | 'pescatarian' | 'keto' | 'paleo';
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export type FoodSource = 'open_food_facts' | 'usda' | 'custom';
export type MealPlanStatus = 'draft' | 'active' | 'completed' | 'archived';

export interface DietaryPreferences {
  userId: string;
  dietType: DietType;
  isDairyFree: boolean;
  isGlutenFree: boolean;
  isNutFree: boolean;
  isSoyFree: boolean;
  isEggFree: boolean;
  isShellfishFree: boolean;
  isLowSodium: boolean;
  isHalal: boolean;
  isKosher: boolean;
  customRestrictions: string[];
}

export interface Food {
  id: string;
  openFoodFactsId: string | null;
  usdaId: string | null;
  name: string;
  brand: string | null;
  barcode: string | null;
  servingSize: number;
  servingUnit: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number | null;
  sugarG: number | null;
  sodiumMg: number | null;
  foodCategory: string | null;
  isVegetarian: boolean | null;
  isVegan: boolean | null;
  isGlutenFree: boolean | null;
  isDairyFree: boolean | null;
  imageUrl: string | null;
  source: FoodSource;
}

export interface CustomFood {
  id: string;
  userId: string;
  name: string;
  brand: string | null;
  servingSize: number;
  servingUnit: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number | null;
  sugarG: number | null;
  sodiumMg: number | null;
  isPublic: boolean;
}

export interface FoodLog {
  id: string;
  userId: string;
  logDate: string;
  mealType: MealType;
  foodId: string | null;
  customFoodId: string | null;
  foodName: string;
  foodBrand: string | null;
  servings: number;
  servingSize: number;
  servingUnit: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number | null;
  isQuickEntry: boolean;
  createdAt: string;
}

export interface DailyNutrition {
  id: string;
  userId: string;
  summaryDate: string;
  totalCalories: number;
  totalProteinG: number;
  totalCarbsG: number;
  totalFatG: number;
  totalFiberG: number;
  targetCalories: number;
  targetProteinG: number;
  targetCarbsG: number;
  targetFatG: number;
  proteinTargetHit: boolean;
  caloriesWithinRange: boolean;
  notes: string | null;
}

export interface FavoriteFood {
  id: string;
  userId: string;
  foodId: string | null;
  customFoodId: string | null;
  defaultServings: number;
  sortOrder: number;
}

export interface MealPlan {
  id: string;
  userId: string;
  weekStartDate: string;
  status: MealPlanStatus;
  targetCalories: number;
  targetProteinG: number;
  targetCarbsG: number;
  targetFatG: number;
  shoppingList: unknown[];
  createdAt: string;
}

export interface MealPlanItem {
  id: string;
  mealPlanId: string;
  planDate: string;
  mealType: string;
  mealName: string;
  mealDescription: string | null;
  prepTime: string | null;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  ingredients: string[];
  instructions: string[];
  isSwapped: boolean;
  isCompleted: boolean;
}

export interface MealSwapSuggestion {
  name: string;
  description: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

// Nutrition progress for UI
export interface NutritionProgress {
  calories: { current: number; target: number; percentage: number };
  protein: { current: number; target: number; percentage: number };
  carbs: { current: number; target: number; percentage: number };
  fat: { current: number; target: number; percentage: number };
}

// Food search result (from any source)
export interface FoodSearchResult {
  id: string;
  name: string;
  brand: string | null;
  servingSize: number;
  servingUnit: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  source: FoodSource | 'favorite' | 'recent';
  imageUrl: string | null;
}
