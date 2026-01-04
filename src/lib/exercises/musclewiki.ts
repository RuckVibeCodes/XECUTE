/**
 * MuscleWiki API Integration
 * Provides high-quality exercise images and videos with male/female variants
 */

const MUSCLEWIKI_BASE_URL = 'https://musclewiki-api.p.rapidapi.com';
const RAPIDAPI_KEY = process.env.MUSCLEWIKI_RAPIDAPI_KEY || '';
const RAPIDAPI_HOST = 'musclewiki-api.p.rapidapi.com';

export type Gender = 'male' | 'female';
export type MediaView = 'front' | 'side' | 'back';

/**
 * Mapping from our exercise IDs to MuscleWiki exercise slugs
 * MuscleWiki uses format: {equipment}-{exercise-name}
 */
const EXERCISE_SLUG_MAP: Record<string, { equipment: string; slug: string }> = {
  // Chest
  barbell_bench_press_medium_grip: { equipment: 'Barbell', slug: 'barbell-bench-press' },
  dumbbell_bench_press: { equipment: 'Dumbbell', slug: 'dumbbell-bench-press' },
  incline_dumbbell_press: { equipment: 'Dumbbell', slug: 'incline-dumbbell-press' },
  decline_dumbbell_press: { equipment: 'Dumbbell', slug: 'decline-dumbbell-press' },
  dumbbell_flyes: { equipment: 'Dumbbell', slug: 'dumbbell-fly' },
  cable_crossover: { equipment: 'Cable', slug: 'cable-crossover' },
  pushups: { equipment: 'Bodyweight', slug: 'push-up' },

  // Back
  barbell_deadlift: { equipment: 'Barbell', slug: 'deadlift' },
  bent_over_barbell_row: { equipment: 'Barbell', slug: 'barbell-row' },
  one_arm_dumbbell_row: { equipment: 'Dumbbell', slug: 'dumbbell-row' },
  pullups: { equipment: 'Bodyweight', slug: 'pull-up' },
  lat_pulldown: { equipment: 'Cable', slug: 'lat-pulldown' },
  seated_cable_rows: { equipment: 'Cable', slug: 'seated-cable-row' },
  t_bar_row: { equipment: 'Barbell', slug: 't-bar-row' },

  // Shoulders
  standing_military_press: { equipment: 'Barbell', slug: 'overhead-press' },
  dumbbell_shoulder_press: { equipment: 'Dumbbell', slug: 'dumbbell-shoulder-press' },
  side_lateral_raise: { equipment: 'Dumbbell', slug: 'lateral-raise' },
  front_dumbbell_raise: { equipment: 'Dumbbell', slug: 'front-raise' },
  reverse_flyes: { equipment: 'Dumbbell', slug: 'reverse-fly' },
  face_pull: { equipment: 'Cable', slug: 'face-pull' },

  // Biceps
  barbell_curl: { equipment: 'Barbell', slug: 'barbell-curl' },
  dumbbell_bicep_curl: { equipment: 'Dumbbell', slug: 'dumbbell-curl' },
  hammer_curls: { equipment: 'Dumbbell', slug: 'hammer-curl' },
  preacher_curl: { equipment: 'Dumbbell', slug: 'preacher-curl' },
  concentration_curls: { equipment: 'Dumbbell', slug: 'concentration-curl' },
  cable_curl: { equipment: 'Cable', slug: 'cable-curl' },

  // Triceps
  triceps_pushdown: { equipment: 'Cable', slug: 'tricep-pushdown' },
  lying_triceps_press: { equipment: 'Barbell', slug: 'skull-crusher' },
  dips_triceps_version: { equipment: 'Bodyweight', slug: 'dip' },
  dumbbell_tricep_extension: { equipment: 'Dumbbell', slug: 'overhead-tricep-extension' },
  close_grip_bench_press: { equipment: 'Barbell', slug: 'close-grip-bench-press' },

  // Quadriceps
  barbell_squat: { equipment: 'Barbell', slug: 'squat' },
  leg_press: { equipment: 'Machine', slug: 'leg-press' },
  leg_extensions: { equipment: 'Machine', slug: 'leg-extension' },
  dumbbell_lunges: { equipment: 'Dumbbell', slug: 'lunge' },
  goblet_squat: { equipment: 'Dumbbell', slug: 'goblet-squat' },
  front_squat: { equipment: 'Barbell', slug: 'front-squat' },
  hack_squat: { equipment: 'Machine', slug: 'hack-squat' },

  // Hamstrings
  romanian_deadlift: { equipment: 'Barbell', slug: 'romanian-deadlift' },
  lying_leg_curls: { equipment: 'Machine', slug: 'lying-leg-curl' },
  seated_leg_curl: { equipment: 'Machine', slug: 'seated-leg-curl' },
  stiff_legged_deadlift: { equipment: 'Barbell', slug: 'stiff-leg-deadlift' },
  good_morning: { equipment: 'Barbell', slug: 'good-morning' },

  // Glutes
  barbell_hip_thrust: { equipment: 'Barbell', slug: 'hip-thrust' },
  glute_bridge: { equipment: 'Bodyweight', slug: 'glute-bridge' },
  cable_kickbacks: { equipment: 'Cable', slug: 'cable-kickback' },

  // Calves
  standing_calf_raises: { equipment: 'Machine', slug: 'calf-raise' },
  seated_calf_raise: { equipment: 'Machine', slug: 'seated-calf-raise' },

  // Core
  plank: { equipment: 'Bodyweight', slug: 'plank' },
  crunches: { equipment: 'Bodyweight', slug: 'crunch' },
  hanging_leg_raise: { equipment: 'Bodyweight', slug: 'hanging-leg-raise' },
  cable_crunch: { equipment: 'Cable', slug: 'cable-crunch' },
  russian_twist: { equipment: 'Bodyweight', slug: 'russian-twist' },
  ab_roller: { equipment: 'Bodyweight', slug: 'ab-wheel-rollout' },
};

/**
 * Get the MuscleWiki image URL for an exercise
 */
export function getExerciseImageUrl(
  exerciseId: string,
  gender: Gender = 'male',
  view: MediaView = 'front'
): string | null {
  const mapping = EXERCISE_SLUG_MAP[exerciseId];
  if (!mapping) return null;

  // MuscleWiki URL pattern: og-{gender}-{Equipment}-{slug}-{view}.jpg
  return `${MUSCLEWIKI_BASE_URL}/stream/images/og_images/og-${gender}-${mapping.equipment}-${mapping.slug}-${view}.jpg`;
}

/**
 * Get the MuscleWiki video/GIF URL for an exercise
 */
export function getExerciseVideoUrl(
  exerciseId: string,
  gender: Gender = 'male'
): string | null {
  const mapping = EXERCISE_SLUG_MAP[exerciseId];
  if (!mapping) return null;

  // MuscleWiki video URL pattern (GIF format)
  return `${MUSCLEWIKI_BASE_URL}/stream/videos/${gender}-${mapping.equipment}-${mapping.slug}.gif`;
}

/**
 * Get all media URLs for an exercise
 */
export interface ExerciseMedia {
  imageUrl: string | null;
  imageSideUrl: string | null;
  videoUrl: string | null;
  hasMedia: boolean;
}

export function getExerciseMedia(
  exerciseId: string,
  gender: Gender = 'male'
): ExerciseMedia {
  const imageUrl = getExerciseImageUrl(exerciseId, gender, 'front');
  const imageSideUrl = getExerciseImageUrl(exerciseId, gender, 'side');
  const videoUrl = getExerciseVideoUrl(exerciseId, gender);

  return {
    imageUrl,
    imageSideUrl,
    videoUrl,
    hasMedia: !!(imageUrl || videoUrl),
  };
}

/**
 * Check if an exercise has MuscleWiki media available
 */
export function hasExerciseMedia(exerciseId: string): boolean {
  return exerciseId in EXERCISE_SLUG_MAP;
}

/**
 * Get headers for MuscleWiki API requests (needed for RapidAPI)
 */
export function getMuscleWikiHeaders(): Record<string, string> {
  return {
    'x-rapidapi-key': RAPIDAPI_KEY,
    'x-rapidapi-host': RAPIDAPI_HOST,
  };
}

/**
 * Fetch exercise media with proper headers (server-side only)
 */
export async function fetchExerciseMedia(
  exerciseId: string,
  gender: Gender = 'male'
): Promise<{ image: ArrayBuffer | null; video: ArrayBuffer | null }> {
  const media = getExerciseMedia(exerciseId, gender);

  const fetchWithHeaders = async (url: string | null) => {
    if (!url || !RAPIDAPI_KEY) return null;

    try {
      const response = await fetch(url, {
        headers: getMuscleWikiHeaders(),
      });

      if (!response.ok) return null;
      return response.arrayBuffer();
    } catch {
      return null;
    }
  };

  const [image, video] = await Promise.all([
    fetchWithHeaders(media.imageUrl),
    fetchWithHeaders(media.videoUrl),
  ]);

  return { image, video };
}

/**
 * List of exercises that have confirmed MuscleWiki coverage
 */
export const EXERCISES_WITH_MEDIA = Object.keys(EXERCISE_SLUG_MAP);
