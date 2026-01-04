/**
 * MuscleWiki API Client
 * Fetches full exercise database from MuscleWiki (1700+ exercises)
 */

const MUSCLEWIKI_BASE_URL = 'https://musclewiki-api.p.rapidapi.com';

// Exercise from list endpoint (minimal data)
interface MuscleWikiExerciseBasic {
  id: number;
  name: string;
}

// Raw API response for single exercise
interface MuscleWikiExerciseRaw {
  id: number;
  name: string;
  category: string; // Equipment type: "Barbell", "Dumbbell", "Cable", etc.
  primary_muscles: string[];
  secondary_muscles?: string[];
  force?: string; // "Push", "Pull", etc.
  mechanic?: string; // "Compound", "Isolation"
  difficulty?: string; // "Beginner", "Intermediate", "Advanced"
  steps?: string[]; // Instructions
  grips?: string[];
  videos?: {
    url: string;
    angle: string;
    gender: 'male' | 'female';
    og_image: string;
  }[];
}

// Normalized exercise for our app
export interface MuscleWikiExercise {
  id: number;
  name: string;
  category: string; // Equipment type: "Barbell", "Dumbbell", etc.
  target: string; // Primary muscle
  difficulty: string;
  instructions: string[];
  videoUrl?: string;
  imageUrl?: string;
  muscles: {
    primary: string[];
    secondary: string[];
  };
  equipment: string;
  force?: string;
  mechanic?: string;
}

export interface MuscleWikiCategory {
  id: string;
  name: string;
  count: number;
}

export interface MuscleWikiMuscle {
  id: string;
  name: string;
  bodyPart: string;
}

/**
 * Get headers for MuscleWiki API requests
 */
function getHeaders(): Record<string, string> {
  const apiKey = process.env.MUSCLEWIKI_RAPIDAPI_KEY;
  if (!apiKey) {
    throw new Error('MUSCLEWIKI_RAPIDAPI_KEY not configured');
  }

  return {
    'x-rapidapi-key': apiKey,
    'x-rapidapi-host': 'musclewiki-api.p.rapidapi.com',
  };
}

/**
 * API Response wrapper for list endpoint
 */
interface MuscleWikiListResponse {
  total: number;
  limit: number;
  offset: number;
  count: number;
  results: MuscleWikiExerciseBasic[];
}

/**
 * Normalize raw API exercise to our format
 */
function normalizeExercise(raw: MuscleWikiExerciseRaw, gender: 'male' | 'female' = 'male'): MuscleWikiExercise {
  // Find video for the requested gender
  const video = raw.videos?.find(v => v.gender === gender && v.angle === 'front')
    || raw.videos?.find(v => v.gender === gender)
    || raw.videos?.[0];

  return {
    id: raw.id,
    name: raw.name,
    category: raw.category || 'Other',
    target: raw.primary_muscles?.[0] || 'Unknown',
    difficulty: raw.difficulty || 'Intermediate',
    instructions: raw.steps || [],
    videoUrl: video?.url,
    imageUrl: video?.og_image,
    muscles: {
      primary: raw.primary_muscles || [],
      secondary: raw.secondary_muscles || [],
    },
    equipment: raw.category || 'Other', // Category IS the equipment type in MuscleWiki
    force: raw.force,
    mechanic: raw.mechanic,
  };
}

/**
 * Fetch a single exercise by ID with full details
 */
export async function fetchExerciseById(exerciseId: number, gender: 'male' | 'female' = 'male'): Promise<MuscleWikiExercise | null> {
  const url = `${MUSCLEWIKI_BASE_URL}/exercises/${exerciseId}`;

  const response = await fetch(url, {
    headers: getHeaders(),
    next: { revalidate: 86400 },
  });

  if (!response.ok) {
    if (response.status === 404) return null;
    throw new Error(`MuscleWiki API error: ${response.status}`);
  }

  const raw: MuscleWikiExerciseRaw = await response.json();
  return normalizeExercise(raw, gender);
}

/**
 * Fetch exercises by name search and get full details
 * Returns normalized exercises with full data
 */
export async function fetchExercises(filters?: {
  target?: string;
  name?: string;
  category?: string;
}, gender: 'male' | 'female' = 'male'): Promise<MuscleWikiExercise[]> {
  const params = new URLSearchParams();
  if (filters?.target) params.append('target', filters.target);
  if (filters?.name) params.append('name', filters.name);
  if (filters?.category) params.append('category', filters.category);
  params.append('limit', '50'); // Get 50 results max

  const queryString = params.toString();
  const url = `${MUSCLEWIKI_BASE_URL}/exercises${queryString ? `?${queryString}` : ''}`;

  const response = await fetch(url, {
    headers: getHeaders(),
    next: { revalidate: 86400 },
  });

  if (!response.ok) {
    throw new Error(`MuscleWiki API error: ${response.status}`);
  }

  const data: MuscleWikiListResponse = await response.json();
  const basicExercises = data.results || [];

  // Fetch full details for top 20 exercises (to avoid too many API calls)
  const exercisesToFetch = basicExercises.slice(0, 20);
  const fullExercises = await Promise.all(
    exercisesToFetch.map(async (basic) => {
      try {
        return await fetchExerciseById(basic.id, gender);
      } catch {
        return null;
      }
    })
  );

  return fullExercises.filter((e): e is MuscleWikiExercise => e !== null);
}

/**
 * Fetch available filter attributes (categories, muscles, equipment)
 */
export async function fetchAttributes(): Promise<{
  categories: string[];
  muscles: string[];
  equipment: string[];
  difficulties: string[];
}> {
  const url = `${MUSCLEWIKI_BASE_URL}/attributes`;

  const response = await fetch(url, {
    headers: getHeaders(),
    next: { revalidate: 86400 * 7 },
  });

  if (!response.ok) {
    throw new Error(`MuscleWiki API error: ${response.status}`);
  }

  return response.json();
}

/**
 * Get exercises by target muscle
 */
export async function getExercisesByMuscle(muscle: string, gender: 'male' | 'female' = 'male'): Promise<MuscleWikiExercise[]> {
  return fetchExercises({ target: muscle }, gender);
}

/**
 * Get exercises by category (e.g., "Barbell", "Dumbbell", "Bodyweight")
 */
export async function getExercisesByCategory(category: string, gender: 'male' | 'female' = 'male'): Promise<MuscleWikiExercise[]> {
  return fetchExercises({ category }, gender);
}

/**
 * Search exercises by name
 */
export async function searchExercises(query: string, gender: 'male' | 'female' = 'male'): Promise<MuscleWikiExercise[]> {
  return fetchExercises({ name: query }, gender);
}

/**
 * Get exercise media URLs for an exercise
 */
export function getExerciseMediaUrls(exercise: MuscleWikiExercise, gender: 'male' | 'female' = 'male'): {
  videoUrl: string | null;
  thumbnailUrl: string | null;
} {
  if (exercise.videoUrl) {
    // Replace gender in URL if needed
    const videoUrl = exercise.videoUrl.replace(/\/(male|female)-/, `/${gender}-`);
    return {
      videoUrl,
      thumbnailUrl: exercise.imageUrl || null,
    };
  }

  return {
    videoUrl: null,
    thumbnailUrl: null,
  };
}

/**
 * Map MuscleWiki exercise to our internal format
 */
export function mapToInternalExercise(mwExercise: MuscleWikiExercise): {
  id: string;
  name: string;
  category: string;
  equipment: string | null;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  instructions: string[];
  difficulty: string;
  videoUrl?: string;
} {
  return {
    id: `mw_${mwExercise.id}`,
    name: mwExercise.name,
    category: mwExercise.category,
    equipment: mwExercise.equipment || null,
    primaryMuscles: mwExercise.muscles?.primary || [mwExercise.target],
    secondaryMuscles: mwExercise.muscles?.secondary || [],
    instructions: mwExercise.instructions || [],
    difficulty: mwExercise.difficulty || 'Intermediate',
    videoUrl: mwExercise.videoUrl,
  };
}

/**
 * MuscleWiki muscle groups mapped to common names
 */
export const MUSCLE_GROUPS = {
  // Upper body push
  chest: ['chest', 'pectorals'],
  shoulders: ['shoulders', 'deltoids', 'front deltoid', 'side deltoid', 'rear deltoid'],
  triceps: ['triceps'],

  // Upper body pull
  back: ['back', 'lats', 'rhomboids', 'traps', 'lower back'],
  biceps: ['biceps'],
  forearms: ['forearms'],

  // Core
  abs: ['abs', 'abdominals', 'obliques', 'core'],

  // Lower body
  quadriceps: ['quadriceps', 'quads'],
  hamstrings: ['hamstrings'],
  glutes: ['glutes', 'gluteus maximus'],
  calves: ['calves'],
  adductors: ['adductors', 'inner thigh'],
  abductors: ['abductors', 'outer thigh'],
} as const;

/**
 * Equipment categories - maps our equipment levels to MuscleWiki categories
 * MuscleWiki uses: Barbell, Dumbbell, Cable, Machine, Bodyweight, Kettlebell, etc.
 */
export const EQUIPMENT_CATEGORIES = {
  gym: ['Barbell', 'Cable', 'Machine', 'Smith Machine', 'Dumbbell', 'EZ Bar'],
  home: ['Dumbbell', 'Kettlebell', 'Resistance Band', 'Bodyweight'],
  bodyweight: ['Bodyweight'],
} as const;
