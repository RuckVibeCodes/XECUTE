import type {
  Exercise,
  ExerciseEquipment,
  ExerciseMuscle,
  ExerciseCategory,
  ExerciseLevel,
  TrainingLocation,
} from '@/lib/types';
import exercisesRaw from './exercises-raw.json';

// Cast the raw JSON to Exercise[] type
export const exercises: Exercise[] = exercisesRaw as Exercise[];

// Equipment available for each training location
const GYM_EQUIPMENT: ExerciseEquipment[] = [
  'barbell',
  'dumbbell',
  'cable',
  'machine',
  'body only',
  'kettlebells',
  'bands',
  'medicine ball',
  'exercise ball',
  'e-z curl bar',
];

const HOME_EQUIPMENT: ExerciseEquipment[] = [
  'body only',
  'dumbbell',
  'bands',
  'kettlebells',
];

// Get equipment based on training location
export function getEquipmentForLocation(location: TrainingLocation): ExerciseEquipment[] {
  switch (location) {
    case 'gym':
      return GYM_EQUIPMENT;
    case 'home':
      return HOME_EQUIPMENT;
    case 'both':
      return Array.from(new Set([...GYM_EQUIPMENT, ...HOME_EQUIPMENT]));
  }
}

// Filter exercises by equipment availability
export function filterByEquipment(
  exerciseList: Exercise[],
  location: TrainingLocation
): Exercise[] {
  const availableEquipment = getEquipmentForLocation(location);
  return exerciseList.filter(
    (e) => e.equipment === null || availableEquipment.includes(e.equipment)
  );
}

// Filter exercises by primary muscle group
export function filterByMuscle(
  exerciseList: Exercise[],
  muscle: ExerciseMuscle
): Exercise[] {
  return exerciseList.filter((e) => e.primaryMuscles.includes(muscle));
}

// Filter exercises by category
export function filterByCategory(
  exerciseList: Exercise[],
  category: ExerciseCategory
): Exercise[] {
  return exerciseList.filter((e) => e.category === category);
}

// Filter exercises by difficulty level
export function filterByLevel(
  exerciseList: Exercise[],
  level: ExerciseLevel
): Exercise[] {
  return exerciseList.filter((e) => e.level === level);
}

// Filter to only compound movements
export function filterCompound(exerciseList: Exercise[]): Exercise[] {
  return exerciseList.filter((e) => e.mechanic === 'compound');
}

// Filter to only isolation movements
export function filterIsolation(exerciseList: Exercise[]): Exercise[] {
  return exerciseList.filter((e) => e.mechanic === 'isolation');
}

// Get exercise by ID
export function getExerciseById(id: string): Exercise | undefined {
  return exercises.find((e) => e.id === id);
}

// Get exercises by IDs
export function getExercisesByIds(ids: string[]): Exercise[] {
  return ids
    .map((id) => getExerciseById(id))
    .filter((e): e is Exercise => e !== undefined);
}

// Search exercises by name
export function searchExercises(query: string): Exercise[] {
  const lowerQuery = query.toLowerCase();
  return exercises.filter((e) =>
    e.name.toLowerCase().includes(lowerQuery)
  );
}

// Get alternative exercises for a given exercise
// Finds exercises that target the same primary muscle with similar equipment
export function getAlternatives(
  exerciseId: string,
  location: TrainingLocation,
  limit: number = 5
): Exercise[] {
  const exercise = getExerciseById(exerciseId);
  if (!exercise) return [];

  const availableEquipment = getEquipmentForLocation(location);
  const primaryMuscle = exercise.primaryMuscles[0];

  return exercises
    .filter((e) => {
      // Not the same exercise
      if (e.id === exerciseId) return false;
      // Must have compatible equipment
      if (e.equipment && !availableEquipment.includes(e.equipment)) return false;
      // Must target same primary muscle
      if (!e.primaryMuscles.includes(primaryMuscle)) return false;
      // Prefer same category (strength)
      if (e.category !== exercise.category) return false;
      return true;
    })
    .slice(0, limit);
}

// Curated list of "best" exercises for each muscle group (gym)
// These are selected based on effectiveness and popularity
export const RECOMMENDED_EXERCISES: Record<ExerciseMuscle, string[]> = {
  chest: ['Barbell_Bench_Press_-_Medium_Grip', 'Dumbbell_Bench_Press', 'Incline_Dumbbell_Press', 'Cable_Crossover', 'Push-Ups'],
  shoulders: ['Standing_Military_Press', 'Seated_Dumbbell_Press', 'Side_Lateral_Raise', 'Front_Dumbbell_Raise', 'Face_Pull'],
  triceps: ['Close-Grip_Barbell_Bench_Press', 'Triceps_Pushdown', 'Dips_-_Triceps_Version', 'Lying_Triceps_Press', 'Overhead_Triceps_Extension'],
  biceps: ['Barbell_Curl', 'Dumbbell_Bicep_Curl', 'Hammer_Curls', 'Concentration_Curls', 'Preacher_Curl'],
  lats: ['Wide-Grip_Lat_Pulldown', 'Bent_Over_Barbell_Row', 'Seated_Cable_Rows', 'Pull-ups', 'T-Bar_Row'],
  'middle back': ['Bent_Over_Barbell_Row', 'Seated_Cable_Rows', 'One-Arm_Dumbbell_Row', 'T-Bar_Row', 'Face_Pull'],
  'lower back': ['Stiff-Legged_Deadlift', 'Back_Extension', 'Good_Morning', 'Superman', 'Hyperextensions_With_No_Hyperextension_Bench'],
  quadriceps: ['Barbell_Squat', 'Leg_Press', 'Leg_Extensions', 'Front_Barbell_Squat', 'Walking_Lunges'],
  hamstrings: ['Romanian_Deadlift', 'Lying_Leg_Curls', 'Stiff-Legged_Deadlift', 'Seated_Leg_Curl', 'Sumo_Deadlift'],
  glutes: ['Barbell_Hip_Thrust', 'Romanian_Deadlift', 'Glute_Bridge', 'Cable_Kickback', 'Walking_Lunges'],
  calves: ['Standing_Calf_Raises', 'Seated_Calf_Raise', 'Calf_Press_On_The_Leg_Press_Machine', 'Donkey_Calf_Raises', 'Smith_Machine_Calf_Raise'],
  abdominals: ['Cable_Crunch', 'Hanging_Leg_Raise', 'Ab_Roller', 'Decline_Crunch', 'Plank'],
  forearms: ['Wrist_Curl', 'Reverse_Barbell_Curl', 'Farmers_Walk', 'Palms-Down_Wrist_Curl_Over_A_Bench', 'Palms-Up_Barbell_Wrist_Curl_Over_A_Bench'],
  traps: ['Barbell_Shrug', 'Dumbbell_Shrug', 'Face_Pull', 'Upright_Barbell_Row', 'Smith_Machine_Shrug'],
  adductors: ['Thigh_Adductor', 'Sumo_Deadlift', 'Wide_Stance_Barbell_Squat', 'Side_Lying_Hip_Adduction', 'Adductor'],
  abductors: ['Thigh_Abductor', 'Side_Lying_Hip_Abduction', 'Clamshells', 'Fire_Hydrant', 'Monster_Walk'],
  neck: ['Neck_Curl', 'Neck_SMR', 'Lying_Face_Down_Plate_Neck_Resistance', 'Lying_Face_Up_Plate_Neck_Resistance', 'Seated_Head_Harness_Neck_Resistance'],
};

// Get count of exercises
export function getExerciseCount(): number {
  return exercises.length;
}

// Get unique muscle groups
export function getMuscleGroups(): ExerciseMuscle[] {
  const muscles = new Set<ExerciseMuscle>();
  exercises.forEach((e) => {
    e.primaryMuscles.forEach((m) => muscles.add(m));
  });
  return Array.from(muscles).sort();
}

// Get unique equipment types
export function getEquipmentTypes(): ExerciseEquipment[] {
  const equipment = new Set<ExerciseEquipment>();
  exercises.forEach((e) => {
    if (e.equipment) equipment.add(e.equipment);
  });
  return Array.from(equipment).sort() as ExerciseEquipment[];
}
