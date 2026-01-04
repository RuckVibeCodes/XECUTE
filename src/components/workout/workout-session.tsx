'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronLeft, Clock, Play, Square } from 'lucide-react';
import Link from 'next/link';
import type { WorkoutTemplate, Exercise, ExerciseSet, EnergyLevel, TrainingLocation } from '@/lib/types';
import { ExerciseCard } from './exercise-card';
import { ExerciseSwap } from './exercise-swap';
import { RestTimer } from './rest-timer';
import { CompletionModal } from './completion-modal';
import { quickCompleteWorkout, completeWorkout, swapExercise, type AlternativeExercise } from '@/lib/actions/workouts';

interface ExerciseWithMeta {
  exercise: Exercise;
  config: WorkoutTemplate['exercises'][0];
  lastPerformance?: { sets: ExerciseSet[] } | null;
}

interface WorkoutSessionProps {
  weeklyWorkoutId: string;
  template: WorkoutTemplate;
  exercises: ExerciseWithMeta[];
  exercisePreferences: Record<string, string>;
  mediaGender?: 'male' | 'female';
  trainingLocation?: TrainingLocation;
  userEquipment?: 'bodyweight' | 'home_basic' | 'home_full' | 'gym';
  hasDynamicExercises?: boolean; // True if exercises are from MuscleWiki API
}

export function WorkoutSession({
  weeklyWorkoutId,
  template,
  exercises: initialExercises,
  // exercisePreferences available for showing swapped exercises differently
  mediaGender = 'male',
  trainingLocation = 'gym',
  userEquipment = 'gym',
  hasDynamicExercises = false,
}: WorkoutSessionProps) {
  const router = useRouter();
  const [exercises, setExercises] = useState(initialExercises);
  const [isStarted, setIsStarted] = useState(false);
  const [startTime, setStartTime] = useState<Date | null>(null);
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [completedExercises, setCompletedExercises] = useState<Set<number>>(new Set());
  const [exerciseLogs, setExerciseLogs] = useState<
    { exerciseId: string; exerciseName: string; sets: ExerciseSet[]; notes?: string }[]
  >([]);
  const [showRestTimer, setShowRestTimer] = useState(false);
  const [restDuration, setRestDuration] = useState(90);
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [swapExerciseIndex, setSwapExerciseIndex] = useState<number | null>(null);

  // Timer effect
  useEffect(() => {
    if (!isStarted || !startTime) return;

    const interval = setInterval(() => {
      setElapsedTime(Math.floor((Date.now() - startTime.getTime()) / 1000));
    }, 1000);

    return () => clearInterval(interval);
  }, [isStarted, startTime]);

  // Format elapsed time
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Start workout
  const handleStart = () => {
    setIsStarted(true);
    setStartTime(new Date());
  };

  // Complete an exercise
  const handleExerciseComplete = (index: number, sets: ExerciseSet[]) => {
    const exerciseData = exercises[index];

    // Add to logs
    setExerciseLogs((prev) => [
      ...prev,
      {
        exerciseId: exerciseData.exercise.id,
        exerciseName: exerciseData.exercise.name,
        sets,
      },
    ]);

    // Mark as completed
    setCompletedExercises((prev) => new Set(Array.from(prev).concat(index)));

    // Show rest timer if not last exercise
    if (index < exercises.length - 1) {
      const nextConfig = exercises[index + 1].config;
      setRestDuration(nextConfig.restSeconds);
      setShowRestTimer(true);
      setCurrentExerciseIndex(index + 1);
    } else {
      // All exercises done
      setShowCompletionModal(true);
    }
  };

  // Rest timer done
  const handleRestComplete = () => {
    setShowRestTimer(false);
  };

  // Skip rest
  const handleSkipRest = () => {
    setShowRestTimer(false);
  };

  // Quick complete (minimal tracking)
  const handleQuickComplete = async (energyLevel?: EnergyLevel) => {
    setIsSubmitting(true);
    try {
      const durationMinutes = startTime
        ? Math.round((Date.now() - startTime.getTime()) / 60000)
        : undefined;

      const result = await quickCompleteWorkout(weeklyWorkoutId, durationMinutes, energyLevel);

      if (result.success) {
        router.push('/workout?completed=true');
      } else {
        console.error('Error completing workout:', result.error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Full complete (with tracking)
  const handleFullComplete = async (energyLevel?: EnergyLevel, notes?: string) => {
    setIsSubmitting(true);
    try {
      const durationMinutes = startTime
        ? Math.round((Date.now() - startTime.getTime()) / 60000)
        : undefined;

      const result = await completeWorkout({
        weeklyWorkoutId,
        completionType: exerciseLogs.length > 0 ? 'full' : 'quick',
        durationMinutes,
        energyLevel,
        notes,
        exerciseLogs,
      });

      if (result.success) {
        router.push('/workout?completed=true');
      } else {
        console.error('Error completing workout:', result.error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle exercise swap
  const handleSwap = async (newExerciseId: string, newExercise?: AlternativeExercise) => {
    if (swapExerciseIndex === null) return;

    const currentExercise = exercises[swapExerciseIndex];

    // Save the swap preference for future workouts
    await swapExercise(currentExercise.exercise.id, newExerciseId);

    // Update the exercise in the current workout
    if (newExercise) {
      // Dynamic exercise from MuscleWiki
      const updatedExercise: Exercise = {
        id: newExercise.id,
        name: newExercise.name,
        force: null,
        level: newExercise.difficulty.toLowerCase() as Exercise['level'],
        mechanic: null,
        equipment: newExercise.equipment as Exercise['equipment'],
        primaryMuscles: [newExercise.primaryMuscle] as Exercise['primaryMuscles'],
        secondaryMuscles: [],
        instructions: newExercise.instructions,
        category: 'strength',
        images: [],
        videoUrl: newExercise.videoUrl,
      };

      setExercises((prev) =>
        prev.map((ex, idx) =>
          idx === swapExerciseIndex
            ? { ...ex, exercise: updatedExercise }
            : ex
        )
      );
    }

    setSwapExerciseIndex(null);
  };

  // Progress calculation
  const progress = (completedExercises.size / exercises.length) * 100;

  // Pre-workout view
  if (!isStarted) {
    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Link
            href="/workout"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-700 text-zinc-400 hover:border-zinc-600 hover:text-white"
          >
            <ChevronLeft className="h-5 w-5" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-white">{template.name}</h1>
            <p className="text-sm text-zinc-400">
              {exercises.length} exercises • ~{template.estimatedMinutes} min
            </p>
          </div>
        </div>

        {/* Exercise preview */}
        <div className="space-y-3">
          <h2 className="text-sm font-medium uppercase tracking-wide text-zinc-500">
            Today&apos;s Exercises
          </h2>
          <div className="space-y-2">
            {exercises.map((ex, index) => (
              <div
                key={ex.exercise.id}
                className="flex items-center gap-3 rounded-lg border border-zinc-800 bg-zinc-900/50 p-3"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-800 text-sm font-bold text-zinc-400">
                  {index + 1}
                </div>
                <div className="flex-1">
                  <p className="font-medium text-white">{ex.exercise.name}</p>
                  <p className="text-sm text-zinc-500">
                    {ex.config.sets} × {ex.config.reps}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Start buttons */}
        <div className="space-y-3">
          <Link
            href={`/workout/${weeklyWorkoutId}/guided`}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 py-4 text-lg font-bold text-white hover:bg-sky-500 tap-scale"
          >
            <Play className="h-5 w-5" />
            Start Guided Workout
          </Link>

          <button
            onClick={handleStart}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-700 py-3 text-zinc-300 hover:border-zinc-600 hover:text-white"
          >
            Standard Mode
          </button>
        </div>

        {/* Quick complete option */}
        <button
          onClick={() => handleQuickComplete()}
          disabled={isSubmitting}
          className="w-full rounded-lg py-3 text-sm text-zinc-500 hover:text-zinc-400"
        >
          Mark Complete Without Tracking
        </button>
      </div>
    );
  }

  // Active workout view
  return (
    <>
      <div className="space-y-6">
        {/* Header with timer */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href="/workout"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-700 text-zinc-400 hover:border-zinc-600 hover:text-white"
            >
              <ChevronLeft className="h-5 w-5" />
            </Link>
            <div>
              <h1 className="font-bold text-white">{template.name}</h1>
              <div className="flex items-center gap-2 text-sm text-zinc-400">
                <Clock className="h-3 w-3" />
                <span>{formatTime(elapsedTime)}</span>
              </div>
            </div>
          </div>

          {/* Progress */}
          <div className="text-right">
            <p className="text-2xl font-bold text-white">
              {completedExercises.size}/{exercises.length}
            </p>
            <p className="text-xs text-zinc-500">Exercises</p>
          </div>
        </div>

        {/* Progress bar */}
        <div className="h-2 overflow-hidden rounded-full bg-zinc-800">
          <div
            className="h-full bg-sky-500 transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Exercises */}
        <div className="space-y-3">
          {exercises.map((ex, index) => (
            <ExerciseCard
              key={ex.exercise.id}
              exercise={ex.exercise}
              config={ex.config}
              exerciseNumber={index + 1}
              totalExercises={exercises.length}
              lastPerformance={ex.lastPerformance}
              isActive={index === currentExerciseIndex}
              isCompleted={completedExercises.has(index)}
              onComplete={(sets) => handleExerciseComplete(index, sets)}
              onSwapRequest={() => setSwapExerciseIndex(index)}
              mediaGender={mediaGender}
              isDynamicExercise={hasDynamicExercises}
            />
          ))}
        </div>

        {/* End workout button */}
        <button
          onClick={() => setShowCompletionModal(true)}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-700 py-3 text-zinc-400 hover:border-zinc-600 hover:text-white"
        >
          <Square className="h-4 w-4" />
          End Workout
        </button>
      </div>

      {/* Rest Timer */}
      {showRestTimer && (
        <RestTimer
          duration={restDuration}
          onComplete={handleRestComplete}
          onSkip={handleSkipRest}
          nextExercise={exercises[currentExerciseIndex]?.exercise.name}
        />
      )}

      {/* Completion Modal */}
      {showCompletionModal && (
        <CompletionModal
          workoutName={template.name}
          duration={startTime ? Math.round((Date.now() - startTime.getTime()) / 60000) : 0}
          exercisesCompleted={completedExercises.size}
          totalExercises={exercises.length}
          isSubmitting={isSubmitting}
          onComplete={handleFullComplete}
          onClose={() => setShowCompletionModal(false)}
        />
      )}

      {/* Exercise Swap Modal */}
      {swapExerciseIndex !== null && (
        <ExerciseSwap
          currentExercise={exercises[swapExerciseIndex].exercise}
          alternatives={exercises[swapExerciseIndex].config.alternatives}
          location={trainingLocation}
          userEquipment={userEquipment}
          onSwap={handleSwap}
          onClose={() => setSwapExerciseIndex(null)}
          isDynamicExercise={hasDynamicExercises}
        />
      )}
    </>
  );
}
