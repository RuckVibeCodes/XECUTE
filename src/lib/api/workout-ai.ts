/**
 * AI Workout Generator - OpenAI-powered workout programming
 * Creates professional-grade workouts like a NASM-certified S&C coach
 *
 * Key principles:
 * - Core compound movements stay consistent for progressive overload tracking
 * - Accessory exercises rotate weekly for variety and balanced development
 * - Proper exercise sequencing (compounds first, isolation last)
 * - Appropriate volume and intensity based on training level
 * - Equipment-aware exercise selection
 */

import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// =============================================
// TYPES
// =============================================

export type WorkoutSplit = 'push' | 'pull' | 'legs' | 'upper' | 'lower' | 'full_body';
export type EquipmentLevel = 'gym' | 'home_full' | 'home_basic' | 'bodyweight';
export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';

export interface GeneratedExercise {
  name: string;
  muscleGroup: string;
  equipment: string;
  sets: number;
  reps: string;
  restSeconds: number;
  tempo?: string;
  isCore: boolean; // Core = compound movement tracked for progressive overload
  targetRPE: number;
  notes?: string;
  videoSearchTerm: string; // For fetching video from MuscleWiki
}

export interface GeneratedWorkout {
  id: string;
  name: string;
  focus: WorkoutSplit;
  exercises: GeneratedExercise[];
  estimatedMinutes: number;
  warmupNotes: string;
  cooldownNotes: string;
}

export interface WorkoutGenerationConfig {
  split: WorkoutSplit;
  equipment: EquipmentLevel;
  difficulty: DifficultyLevel;
  weekNumber: number;
  previousCoreLifts?: string[]; // Keep these consistent
  avoidExercises?: string[]; // User preferences
  focusAreas?: string[]; // e.g., "weak chest", "lagging hamstrings"
  timeLimit?: number; // minutes
  injuryConsiderations?: string[];
}

// =============================================
// SYSTEM PROMPT
// =============================================

const WORKOUT_SYSTEM_PROMPT = `You are an elite strength & conditioning coach with NASM, CSCS, and USAW certifications. You design workouts for serious athletes and dedicated lifters.

YOUR PROGRAMMING PHILOSOPHY:
1. PROGRESSIVE OVERLOAD IS KING
   - Core compound movements stay consistent week-to-week for tracking
   - Beginners: 3 sets, focus on form
   - Intermediate: 4 sets, moderate intensity
   - Advanced: 4-5 sets, high intensity, periodization

2. EXERCISE SEQUENCING (ALWAYS FOLLOW THIS ORDER)
   - Compound/power movements first (when fresh)
   - Secondary compounds next
   - Isolation/accessory work last
   - Core/abs at the end if included

3. VOLUME & INTENSITY BY LEVEL
   Beginner: 12-16 total sets, RPE 6-7, form focus
   Intermediate: 16-20 total sets, RPE 7-8
   Advanced: 18-24 total sets, RPE 8-9, intensifiers allowed

4. EQUIPMENT CONSTRAINTS
   - Gym: Full equipment (barbells, cables, machines, dumbbells)
   - Home Full: Barbell, rack, dumbbells, bench (no cables/machines)
   - Home Basic: Dumbbells, bands, kettlebells only
   - Bodyweight: Calisthenics only (pull-up bar okay)

5. REST PERIODS
   - Heavy compounds (RPE 8+): 2-3 minutes
   - Moderate compounds: 90-120 seconds
   - Isolation work: 60-90 seconds
   - Supersets: 60 seconds between exercises

6. REP RANGES BY GOAL
   - Strength: 3-6 reps
   - Hypertrophy: 8-12 reps
   - Endurance/Pump: 12-15+ reps
   Mix rep ranges within workout for complete development

WORKOUT SPLIT GUIDELINES:

PUSH DAY:
Core: Bench Press variation, Overhead Press variation
Secondary: Incline press, Dips
Accessories: Lateral raises, Tricep work, Chest flyes

PULL DAY:
Core: Row variation (bent-over, cable, or machine), Pulldown/Pull-up variation
Secondary: Face pulls, Shrugs
Accessories: Bicep curls (2 variations), Rear delt work

LEGS DAY:
Core: Squat variation, Hip hinge variation (RDL, deadlift)
Secondary: Leg press/Lunges, Leg curl
Accessories: Leg extensions, Calf raises, Glute work

UPPER DAY:
Core: Horizontal press, Horizontal pull
Secondary: Vertical press, Vertical pull
Accessories: Lateral raises, Arm work

LOWER DAY:
Core: Squat pattern, Hinge pattern
Secondary: Single-leg work
Accessories: Isolation for quads, hams, glutes, calves

FULL BODY:
Core: One push, one pull, one leg exercise
Secondary: 1-2 accessories per movement pattern
Keep total exercises to 5-6 for time efficiency

OUTPUT FORMAT:
You MUST respond with valid JSON only. No markdown, no explanation, just the JSON object.`;

// =============================================
// WORKOUT GENERATION
// =============================================

export async function generateAIWorkout(
  config: WorkoutGenerationConfig
): Promise<GeneratedWorkout | null> {
  const {
    split,
    equipment,
    difficulty,
    weekNumber,
    previousCoreLifts,
    avoidExercises,
    focusAreas,
    timeLimit,
    injuryConsiderations,
  } = config;

  const equipmentDescription = {
    gym: 'Full gym: barbells, dumbbells, cables, machines, benches, racks',
    home_full: 'Home gym: barbell, squat rack, dumbbells, adjustable bench (NO cables or machines)',
    home_basic: 'Basic home: dumbbells, resistance bands, kettlebells, bodyweight',
    bodyweight: 'Bodyweight only (pull-up bar is acceptable)',
  }[equipment];

  const userPrompt = `Generate a ${split.toUpperCase()} workout for week ${weekNumber}.

CONSTRAINTS:
- Equipment: ${equipmentDescription}
- Difficulty: ${difficulty}
- Time limit: ${timeLimit || 45}-${timeLimit ? timeLimit + 15 : 60} minutes
${previousCoreLifts?.length ? `- Keep these core lifts for progressive overload: ${previousCoreLifts.join(', ')}` : ''}
${avoidExercises?.length ? `- AVOID these exercises: ${avoidExercises.join(', ')}` : ''}
${focusAreas?.length ? `- Extra emphasis on: ${focusAreas.join(', ')}` : ''}
${injuryConsiderations?.length ? `- Injury considerations: ${injuryConsiderations.join(', ')}` : ''}

WEEK VARIATION:
Week ${weekNumber % 4 + 1} of 4-week mesocycle.
${weekNumber % 4 === 0 ? 'DELOAD WEEK: Reduce volume by 40%, keep intensity moderate.' :
  weekNumber % 4 === 3 ? 'PEAK WEEK: Highest intensity, moderate volume.' :
  weekNumber % 4 === 1 ? 'ACCUMULATION: Higher volume, moderate intensity.' :
  'INTENSIFICATION: Moderate volume, building intensity.'}

Respond with ONLY this JSON structure (no markdown):
{
  "name": "Creative workout name",
  "exercises": [
    {
      "name": "Exercise Name",
      "muscleGroup": "primary muscle",
      "equipment": "equipment used",
      "sets": 4,
      "reps": "8-10",
      "restSeconds": 90,
      "tempo": "3-1-1-0",
      "isCore": true,
      "targetRPE": 8,
      "notes": "Optional coaching cue",
      "videoSearchTerm": "search term for musclewiki"
    }
  ],
  "warmupNotes": "Specific warmup instructions",
  "cooldownNotes": "Cooldown/stretching notes"
}`;

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: WORKOUT_SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.7,
      max_tokens: 2000,
      response_format: { type: 'json_object' },
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      console.error('[WorkoutAI] No content in response');
      return null;
    }

    const parsed = JSON.parse(content);

    // Calculate estimated time
    const totalSets = parsed.exercises.reduce(
      (sum: number, ex: GeneratedExercise) => sum + ex.sets,
      0
    );
    const avgRestMinutes = parsed.exercises.reduce(
      (sum: number, ex: GeneratedExercise) => sum + ex.restSeconds,
      0
    ) / parsed.exercises.length / 60;
    const estimatedMinutes = Math.round(totalSets * (1.5 + avgRestMinutes) + 10); // +10 for warmup

    return {
      id: `ai_${split}_w${weekNumber}_${Date.now()}`,
      name: parsed.name,
      focus: split,
      exercises: parsed.exercises,
      estimatedMinutes,
      warmupNotes: parsed.warmupNotes || 'Light cardio 5 min, dynamic stretching',
      cooldownNotes: parsed.cooldownNotes || 'Static stretching 5 min, foam roll',
    };
  } catch (error) {
    console.error('[WorkoutAI] Error generating workout:', error);
    return null;
  }
}

// =============================================
// WEEKLY PLAN GENERATION
// =============================================

export async function generateAIWeeklyPlan(params: {
  liftingDays: number;
  equipment: EquipmentLevel;
  difficulty: DifficultyLevel;
  weekNumber: number;
  userGoal?: 'strength' | 'hypertrophy' | 'fat_loss' | 'general';
  previousWeekCoreLifts?: Record<WorkoutSplit, string[]>;
}): Promise<GeneratedWorkout[]> {
  const { liftingDays, equipment, difficulty, weekNumber, previousWeekCoreLifts } = params;

  // Determine split based on training days
  let splitPattern: WorkoutSplit[];
  switch (liftingDays) {
    case 2:
      splitPattern = ['full_body', 'full_body'];
      break;
    case 3:
      splitPattern = ['push', 'pull', 'legs'];
      break;
    case 4:
      splitPattern = ['upper', 'lower', 'upper', 'lower'];
      break;
    case 5:
      splitPattern = ['push', 'pull', 'legs', 'upper', 'lower'];
      break;
    case 6:
      splitPattern = ['push', 'pull', 'legs', 'push', 'pull', 'legs'];
      break;
    default:
      splitPattern = ['upper', 'lower', 'upper', 'lower'];
  }

  // Generate each workout
  const workouts: GeneratedWorkout[] = [];

  for (let i = 0; i < splitPattern.length; i++) {
    const split = splitPattern[i];
    const previousCoreLifts = previousWeekCoreLifts?.[split];

    console.log(`[WorkoutAI] Generating ${split} workout (${i + 1}/${splitPattern.length})...`);

    const workout = await generateAIWorkout({
      split,
      equipment,
      difficulty,
      weekNumber,
      previousCoreLifts,
      timeLimit: liftingDays >= 5 ? 45 : 60, // Shorter if more days
    });

    if (workout) {
      // Add day identifier to name for clarity
      workout.name = `${splitPattern.length > 3 ? `Day ${i + 1}: ` : ''}${workout.name}`;
      workouts.push(workout);
    } else {
      console.warn(`[WorkoutAI] Failed to generate ${split} workout, will retry...`);
      // Retry once
      const retry = await generateAIWorkout({
        split,
        equipment,
        difficulty,
        weekNumber,
        previousCoreLifts,
      });
      if (retry) {
        retry.name = `${splitPattern.length > 3 ? `Day ${i + 1}: ` : ''}${retry.name}`;
        workouts.push(retry);
      }
    }

    // Small delay to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 500));
  }

  return workouts;
}

// =============================================
// VIDEO MATCHING
// =============================================

/**
 * Convert AI-generated exercise to MuscleWiki search parameters
 */
export function getVideoSearchParams(exercise: GeneratedExercise): {
  name: string;
  target?: string;
  equipment?: string;
} {
  return {
    name: exercise.videoSearchTerm || exercise.name,
    target: exercise.muscleGroup,
    equipment: exercise.equipment,
  };
}
