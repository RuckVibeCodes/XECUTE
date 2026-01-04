import { redirect, notFound } from 'next/navigation';
import { AppHeader } from '@/components/layout/app-header';
import { WorkoutSession } from '@/components/workout/workout-session';
import { getCurrentUser } from '@/lib/actions/auth';
import { getWorkoutTemplateById } from '@/lib/workout-templates';
import { getExerciseById } from '@/lib/exercises/database';
import { getExercisePreferences, getLastExercisePerformance, getWorkoutPreferences } from '@/lib/actions/workouts';
import { createServerClient } from '@/lib/db/supabase';
import { auth } from '@clerk/nextjs/server';
import type { Exercise, WorkoutTemplate, WorkoutExercise } from '@/lib/types';
import type { GeneratedExercise } from '@/lib/workout-generator';
import type { GeneratedExercise as AIGeneratedExercise } from '@/lib/api/workout-ai';

// Type guard to check if exercise is from AI generator
function isAIGeneratedExercise(ex: unknown): ex is AIGeneratedExercise & { videoUrl?: string; muscleWikiId?: number } {
  return typeof ex === 'object' && ex !== null && 'name' in ex && !('exercise' in ex);
}

interface WorkoutSessionPageProps {
  params: Promise<{ id: string }>;
}

export default async function WorkoutSessionPage({ params }: WorkoutSessionPageProps) {
  const { id } = await params;
  const user = await getCurrentUser();

  if (!user) {
    redirect('/sign-in');
  }

  if (!user.onboarding_completed) {
    redirect('/onboarding');
  }

  // Get the weekly workout
  const { userId } = await auth();
  if (!userId) redirect('/sign-in');

  const supabase = createServerClient();

  const { data: internalUser } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!internalUser) redirect('/sign-in');

  const { data: weeklyWorkout } = await supabase
    .from('weekly_workouts')
    .select('*')
    .eq('id', id)
    .eq('user_id', internalUser.id)
    .single();

  if (!weeklyWorkout) {
    notFound();
  }

  // Check if already completed
  if (weeklyWorkout.completed_at) {
    redirect('/workout');
  }

  // Get user's workout preferences (for media gender)
  const workoutPrefs = await getWorkoutPreferences();
  const mediaGender = workoutPrefs?.mediaGender || 'male';

  // Get exercise preferences (swaps)
  const exercisePreferences = await getExercisePreferences();

  // Check if this workout has dynamically generated exercises
  const generatedExercises = weeklyWorkout.generated_exercises as (GeneratedExercise | AIGeneratedExercise)[] | null;

  let template: WorkoutTemplate;
  let exercisesWithMeta: {
    exercise: Exercise;
    config: WorkoutExercise;
    lastPerformance: { sets: { weight: number | null; reps: number; rpe: number | null }[] } | null;
  }[];

  if (generatedExercises && generatedExercises.length > 0) {
    // Check if this is AI-generated format or old format
    const isAIFormat = isAIGeneratedExercise(generatedExercises[0]);

    if (isAIFormat) {
      // Handle AI-generated exercises (new format)
      const aiExercises = generatedExercises as (AIGeneratedExercise & { videoUrl?: string; muscleWikiId?: number })[];

      template = {
        id: weeklyWorkout.workout_template_id || 'ai_generated',
        name: weeklyWorkout.workout_name,
        type: weeklyWorkout.workout_type as 'strength_priority' | 'strength_accessory' | 'cardio_liss' | 'cardio_hiit' | 'active_recovery',
        estimatedMinutes: aiExercises.reduce((sum, e) => sum + (e.sets * 2), 0) + 5,
        equipmentRequired: [],
        exercises: aiExercises.map((ae) => ({
          exerciseId: ae.muscleWikiId?.toString() || `ai_${ae.name.toLowerCase().replace(/\s+/g, '_')}`,
          sets: ae.sets,
          reps: ae.reps,
          restSeconds: ae.restSeconds,
          targetRPE: ae.targetRPE,
          notes: ae.isCore ? 'Core movement - track for progress' : ae.notes,
        })),
      };

      exercisesWithMeta = await Promise.all(
        aiExercises.map(async (ae) => {
          const exerciseId = ae.muscleWikiId?.toString() || `ai_${ae.name.toLowerCase().replace(/\s+/g, '_')}`;
          const lastPerformance = await getLastExercisePerformance(exerciseId);

          const exerciseData: Exercise = {
            id: exerciseId,
            name: ae.name,
            force: null,
            level: 'intermediate',
            mechanic: null,
            equipment: ae.equipment as Exercise['equipment'] || null,
            primaryMuscles: [ae.muscleGroup] as Exercise['primaryMuscles'],
            secondaryMuscles: [],
            instructions: ae.notes ? [ae.notes] : [],
            category: 'strength',
            images: [],
            videoUrl: ae.videoUrl,
          };

          return {
            exercise: exerciseData,
            config: {
              exerciseId,
              sets: ae.sets,
              reps: ae.reps,
              restSeconds: ae.restSeconds,
              targetRPE: ae.targetRPE,
              notes: ae.isCore ? 'Core movement - track for progress' : ae.notes,
            },
            lastPerformance,
          };
        })
      );
    } else {
      // Handle old MuscleWiki format
      const mwExercises = generatedExercises as GeneratedExercise[];

      template = {
        id: weeklyWorkout.workout_template_id || 'generated',
        name: weeklyWorkout.workout_name,
        type: weeklyWorkout.workout_type as 'strength_priority' | 'strength_accessory' | 'cardio_liss' | 'cardio_hiit' | 'active_recovery',
        estimatedMinutes: mwExercises.reduce((sum, e) => sum + (e.sets * 2), 0) + 5,
        equipmentRequired: [],
        exercises: mwExercises.map((ge) => ({
          exerciseId: ge.exercise?.id?.toString() || `mw_${ge.exercise?.name?.toLowerCase().replace(/\s+/g, '_')}`,
          sets: ge.sets,
          reps: ge.reps,
          restSeconds: ge.restSeconds,
          targetRPE: ge.targetRPE,
          notes: ge.isCore ? 'Core movement - track for progress' : undefined,
        })),
      };

      exercisesWithMeta = await Promise.all(
        mwExercises.map(async (ge) => {
          const exerciseId = ge.exercise?.id?.toString() || `mw_${ge.exercise?.name?.toLowerCase().replace(/\s+/g, '_')}`;
          const lastPerformance = await getLastExercisePerformance(exerciseId);

          const exerciseData: Exercise = {
            id: exerciseId,
            name: ge.exercise?.name || 'Unknown Exercise',
            force: null,
            level: (ge.exercise?.difficulty as 'beginner' | 'intermediate' | 'expert') || 'intermediate',
            mechanic: null,
            equipment: ge.exercise?.equipment as Exercise['equipment'] || null,
            primaryMuscles: (ge.exercise?.muscles?.primary || [ge.exercise?.target]).filter(Boolean) as Exercise['primaryMuscles'],
            secondaryMuscles: (ge.exercise?.muscles?.secondary || []) as Exercise['secondaryMuscles'],
            instructions: ge.exercise?.instructions || [],
            category: 'strength',
            images: [],
            videoUrl: ge.exercise?.videoUrl,
          };

          return {
            exercise: exerciseData,
            config: {
              exerciseId,
              sets: ge.sets,
              reps: ge.reps,
              restSeconds: ge.restSeconds,
              targetRPE: ge.targetRPE,
              notes: ge.isCore ? 'Core movement - track for progress' : undefined,
            },
            lastPerformance,
          };
        })
      );
    }
  } else {
    // Fallback to static template
    const staticTemplate = weeklyWorkout.workout_template_id
      ? getWorkoutTemplateById(weeklyWorkout.workout_template_id)
      : null;

    if (!staticTemplate) {
      notFound();
    }

    template = staticTemplate;

    exercisesWithMeta = await Promise.all(
      staticTemplate.exercises.map(async (config) => {
        // Check if user has swapped this exercise
        const exerciseId = exercisePreferences[config.exerciseId] || config.exerciseId;
        const exercise = getExerciseById(exerciseId);

        // Get last performance for progressive overload
        const lastPerformance = await getLastExercisePerformance(exerciseId);

        // If exercise not found in DB (custom exercise), create minimal object
        const exerciseData: Exercise = exercise || {
          id: exerciseId,
          name: exerciseId.replace(/_/g, ' '),
          force: null,
          level: 'beginner',
          mechanic: null,
          equipment: null,
          primaryMuscles: [],
          secondaryMuscles: [],
          instructions: [],
          category: 'strength',
          images: [],
        };

        return {
          exercise: exerciseData,
          config,
          lastPerformance,
        };
      })
    );
  }

  // Derive user equipment level from available equipment
  const deriveUserEquipment = (): 'bodyweight' | 'home_basic' | 'home_full' | 'gym' => {
    const equipment = workoutPrefs?.equipmentAvailable || [];
    if (equipment.includes('barbell') || equipment.includes('cable') || equipment.includes('machine')) {
      return 'gym';
    }
    if (equipment.includes('kettlebell')) {
      return 'home_full';
    }
    if (equipment.includes('dumbbell') || equipment.includes('bands')) {
      return 'home_basic';
    }
    return 'bodyweight';
  };

  const userEquipment = deriveUserEquipment();

  return (
    <div className="flex min-h-screen flex-col bg-black pb-20">
      <AppHeader />

      <main className="mx-auto w-full max-w-md flex-1 px-4 py-6">
        <WorkoutSession
          weeklyWorkoutId={id}
          template={template}
          exercises={exercisesWithMeta}
          exercisePreferences={exercisePreferences}
          mediaGender={mediaGender as 'male' | 'female'}
          trainingLocation={workoutPrefs?.equipmentAvailable?.includes('barbell') ? 'gym' : 'home'}
          userEquipment={userEquipment}
          hasDynamicExercises={!!(generatedExercises && generatedExercises.length > 0)}
        />
      </main>
    </div>
  );
}
