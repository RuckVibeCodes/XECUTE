'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronLeft, Clock, Pause, Play, Trophy, Dumbbell, Timer } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ExerciseJournalCard } from './exercise-journal-card';
import { SessionSummary } from './session-summary';
import { RestTimer } from './rest-timer';
import { PRCelebration } from './pr-celebration';
import { ExerciseSwap } from '../exercise-swap';
import { completeWorkout, swapExercise, type AlternativeExercise } from '@/lib/actions/workouts';
import { generateSessionSummary } from '@/lib/actions/coach';
import { playSetCompleteSound, playWorkoutCompleteSound } from '@/lib/sounds';
import type { WorkoutTemplate, Exercise, ExerciseSet, EnergyLevel, TrainingLocation } from '@/lib/types';

interface ExerciseWithMeta {
  exercise: Exercise;
  config: WorkoutTemplate['exercises'][0];
  lastPerformance?: { sets: ExerciseSet[] } | null;
}

interface GuidedWorkoutSessionProps {
  weeklyWorkoutId: string;
  template: WorkoutTemplate;
  exercises: ExerciseWithMeta[];
  exercisePreferences: Record<string, string>;
  mediaGender?: 'male' | 'female';
  trainingLocation?: TrainingLocation;
  userEquipment?: 'bodyweight' | 'home_basic' | 'home_full' | 'gym';
  hasDynamicExercises?: boolean;
}

export function GuidedWorkoutSession({
  weeklyWorkoutId,
  template,
  exercises: initialExercises,
  mediaGender = 'male',
  trainingLocation = 'gym',
  userEquipment = 'gym',
  hasDynamicExercises = false,
}: GuidedWorkoutSessionProps) {
  const router = useRouter();
  const [exercises, setExercises] = useState(initialExercises);
  const [startTime] = useState<Date>(new Date());
  const [elapsedTime, setElapsedTime] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Per-exercise completed sets (Map of exerciseIndex -> array of sets)
  const [exerciseSets, setExerciseSets] = useState<Map<number, ExerciseSet[]>>(new Map());

  // Target sets per exercise (can be increased with "Add Set")
  const [targetSets, setTargetSets] = useState<Map<number, number>>(
    new Map(initialExercises.map((ex, i) => [i, ex.config.sets]))
  );

  // UI state
  const [showRestTimer, setShowRestTimer] = useState(false);
  const [restDuration, setRestDuration] = useState(90);
  const [currentRestExerciseIndex, setCurrentRestExerciseIndex] = useState<number>(0);
  const [currentRestSetNumber, setCurrentRestSetNumber] = useState<number>(1);
  const [showSummary, setShowSummary] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [swapExerciseIndex, setSwapExerciseIndex] = useState<number | null>(null);

  // PR celebration state
  const [prCelebration, setPrCelebration] = useState<{
    exerciseName: string;
    newWeight: number;
    previousWeight: number | null;
    reps: number;
  } | null>(null);

  // Track PRs hit this session
  const [sessionPRs, setSessionPRs] = useState<Map<number, number>>(new Map());

  // Coach message state
  const [coachMessage, setCoachMessage] = useState<string | null>(null);
  const [isLoadingCoach, setIsLoadingCoach] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Calculate overall progress (moved up so other calculations can use it)
  const totalTargetSets = exercises.reduce(
    (sum, ex, i) => sum + (targetSets.get(i) || ex.config.sets),
    0
  );
  const totalCompletedSets = Array.from(exerciseSets.values()).reduce(
    (sum, sets) => sum + sets.filter(Boolean).length,
    0
  );
  const overallProgress = Math.round((totalCompletedSets / totalTargetSets) * 100);

  // Calculate total volume
  const totalVolume = useMemo(() => {
    let volume = 0;
    exerciseSets.forEach((sets) => {
      sets.forEach((set) => {
        if (set.weight && set.reps) {
          volume += set.weight * set.reps;
        }
      });
    });
    return volume;
  }, [exerciseSets]);

  // Format volume for display (e.g., 12,450 lbs)
  const formattedVolume = totalVolume.toLocaleString();

  // Calculate exercises with at least one set completed
  const exercisesStarted = useMemo(() => {
    let count = 0;
    exerciseSets.forEach((sets) => {
      if (sets.some(Boolean)) count++;
    });
    return count;
  }, [exerciseSets]);

  // Estimate remaining time based on remaining sets and avg rest
  const estimatedRemainingMinutes = useMemo(() => {
    const remainingSets = totalTargetSets - totalCompletedSets;
    const avgRestSeconds = 90; // Average rest time
    const avgSetSeconds = 45; // Average time to complete a set
    return Math.round((remainingSets * (avgRestSeconds + avgSetSeconds)) / 60);
  }, [totalTargetSets, totalCompletedSets]);

  // Timer effect
  useEffect(() => {
    if (isPaused || showSummary) return;

    const interval = setInterval(() => {
      setElapsedTime(Math.floor((Date.now() - startTime.getTime()) / 1000));
    }, 1000);

    return () => clearInterval(interval);
  }, [startTime, isPaused, showSummary]);

  // Format time
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Handle set completion for a specific exercise
  const handleSetComplete = (exerciseIndex: number, setIndex: number, set: ExerciseSet) => {
    const exerciseData = exercises[exerciseIndex];
    const previousPR = exerciseData.lastPerformance?.sets.reduce(
      (max, s) => Math.max(max, s.weight || 0), 0
    ) || 0;
    const sessionPR = sessionPRs.get(exerciseIndex) || 0;
    const currentBestWeight = Math.max(previousPR, sessionPR);

    // Check if this set is a new PR
    const setWeight = set.weight || 0;
    const isNewPR = setWeight > 0 && setWeight > currentBestWeight;

    // Update exercise sets
    setExerciseSets((prev) => {
      const newMap = new Map(prev);
      const currentSets = [...(newMap.get(exerciseIndex) || [])];
      currentSets[setIndex] = set;
      newMap.set(exerciseIndex, currentSets);
      return newMap;
    });

    // Play sounds
    if (isNewPR) {
      // Update session PRs tracking
      setSessionPRs((prev) => {
        const newMap = new Map(prev);
        newMap.set(exerciseIndex, setWeight);
        return newMap;
      });

      // Show PR celebration modal
      setPrCelebration({
        exerciseName: exerciseData.exercise.name,
        newWeight: setWeight,
        previousWeight: previousPR > 0 ? previousPR : null,
        reps: set.reps,
      });
    } else {
      // Regular set completion sound
      playSetCompleteSound();
    }

    // Get rest duration from exercise config (varies by compound vs accessory)
    const exerciseConfig = exercises[exerciseIndex].config;
    const restSeconds = exerciseConfig.restSeconds || 90; // Default 90s if not specified

    // Track which exercise/set we're resting after
    setCurrentRestExerciseIndex(exerciseIndex);
    setCurrentRestSetNumber(setIndex + 2); // Next set number
    setRestDuration(restSeconds);
    setShowRestTimer(true);
  };

  // Handle adding a set to an exercise
  const handleAddSet = (exerciseIndex: number) => {
    setTargetSets((prev) => {
      const newMap = new Map(prev);
      const current = newMap.get(exerciseIndex) || exercises[exerciseIndex].config.sets;
      newMap.set(exerciseIndex, current + 1);
      return newMap;
    });
  };

  // Build exercise logs for submission
  const buildExerciseLogs = () => {
    return exercises
      .map((ex, index) => {
        const sets = exerciseSets.get(index) || [];
        if (sets.length === 0) return null;
        return {
          exerciseId: ex.exercise.id,
          exerciseName: ex.exercise.name,
          sets: sets.filter(Boolean),
        };
      })
      .filter(Boolean) as { exerciseId: string; exerciseName: string; sets: ExerciseSet[] }[];
  };

  // Fetch Coach X message
  const fetchCoachMessage = async () => {
    setIsLoadingCoach(true);
    try {
      const exerciseLogs = buildExerciseLogs();
      const totalSets = exerciseLogs.reduce((sum, log) => sum + log.sets.length, 0);
      const totalReps = exerciseLogs.reduce(
        (sum, log) => sum + log.sets.reduce((s, set) => s + set.reps, 0),
        0
      );
      const totalVolume = exerciseLogs.reduce(
        (sum, log) =>
          sum + log.sets.reduce((s, set) => s + (set.weight || 0) * set.reps, 0),
        0
      );
      const avgRpe =
        exerciseLogs.reduce(
          (sum, log) =>
            sum +
            log.sets.reduce((s, set) => s + (set.rpe || 0), 0) /
              Math.max(log.sets.filter((s) => s.rpe).length, 1),
          0
        ) / exerciseLogs.length || undefined;

      const message = await generateSessionSummary({
        workoutName: template.name,
        durationMinutes: Math.round((Date.now() - startTime.getTime()) / 60000),
        totalSets,
        totalReps,
        totalVolume,
        avgRpe,
      });

      if (message) {
        setCoachMessage(message);
      }
    } catch (error) {
      console.error('Error fetching coach message:', error);
    } finally {
      setIsLoadingCoach(false);
    }
  };

  // Handle rest timer complete
  const handleRestComplete = () => {
    setShowRestTimer(false);
  };

  // Handle finishing workout
  const handleFinish = () => {
    playWorkoutCompleteSound();
    fetchCoachMessage();
    setShowSummary(true);
  };

  // Handle workout completion
  const handleWorkoutComplete = async (energyLevel?: EnergyLevel, notes?: string) => {
    setIsSubmitting(true);
    try {
      const durationMinutes = Math.round((Date.now() - startTime.getTime()) / 60000);
      const exerciseLogs = buildExerciseLogs();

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
    await swapExercise(currentExercise.exercise.id, newExerciseId);

    if (newExercise) {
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
          idx === swapExerciseIndex ? { ...ex, exercise: updatedExercise } : ex
        )
      );
    }

    setSwapExerciseIndex(null);
  };

  // Handle exit
  const handleExit = () => {
    const hasLoggedSets = Array.from(exerciseSets.values()).some((sets) => sets.length > 0);
    if (hasLoggedSets) {
      setShowExitConfirm(true);
    } else {
      router.push('/workout');
    }
  };

  // Build PRs list for summary
  const buildPRsList = () => {
    const prsList: Array<{
      exerciseName: string;
      weight: number;
      previousWeight: number | null;
    }> = [];

    sessionPRs.forEach((weight, exerciseIndex) => {
      const exerciseData = exercises[exerciseIndex];
      const previousPR = exerciseData.lastPerformance?.sets.reduce(
        (max, s) => Math.max(max, s.weight || 0), 0
      ) || null;

      prsList.push({
        exerciseName: exerciseData.exercise.name,
        weight,
        previousWeight: previousPR && previousPR > 0 ? previousPR : null,
      });
    });

    return prsList;
  };

  // Show summary screen
  if (showSummary) {
    return (
      <SessionSummary
        workoutName={template.name}
        duration={Math.round((Date.now() - startTime.getTime()) / 60000)}
        exerciseLogs={buildExerciseLogs()}
        prs={buildPRsList()}
        coachMessage={coachMessage}
        isLoadingCoach={isLoadingCoach}
        isSubmitting={isSubmitting}
        onComplete={handleWorkoutComplete}
      />
    );
  }

  return (
    <>
      {/* Fixed Header */}
      <div className="fixed top-0 left-0 right-0 z-40 bg-black/90 backdrop-blur-lg border-b border-zinc-800 safe-top">
        <div className="flex items-center justify-between px-4 py-3">
          <button
            onClick={handleExit}
            className="flex h-10 w-10 items-center justify-center rounded-full text-zinc-400 hover:text-white"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>

          <div className="flex-1 mx-4">
            <h1 className="text-center font-semibold text-white truncate">{template.name}</h1>
            <div className="flex items-center justify-center gap-2 text-xs text-zinc-500">
              <div className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                <span className="tabular-nums">{formatTime(elapsedTime)}</span>
              </div>
              <span className="text-zinc-700">•</span>
              <div className="flex items-center gap-1">
                <Dumbbell className="h-3 w-3" />
                <span>{exercisesStarted}/{exercises.length}</span>
              </div>
              {estimatedRemainingMinutes > 0 && (
                <>
                  <span className="text-zinc-700">•</span>
                  <div className="flex items-center gap-1">
                    <Timer className="h-3 w-3" />
                    <span>~{estimatedRemainingMinutes}m left</span>
                  </div>
                </>
              )}
            </div>
          </div>

          <button
            onClick={() => setIsPaused(!isPaused)}
            className={cn(
              'flex h-10 w-10 items-center justify-center rounded-full',
              isPaused ? 'bg-sky-500 text-white' : 'bg-zinc-800 text-zinc-400'
            )}
          >
            {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          </button>
        </div>

        {/* Progress bar */}
        <div className="h-1 bg-zinc-800">
          <div
            className={cn(
              'h-full transition-all duration-300',
              overallProgress === 100 ? 'bg-emerald-500' : 'bg-sky-500'
            )}
            style={{ width: `${overallProgress}%` }}
          />
        </div>
      </div>

      {/* Main Content */}
      <div className="pt-[88px] pb-24 px-4">
        {/* Journal Header */}
        <div className="flex items-center justify-between py-4">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-amber-400" />
            <span className="font-medium text-white">Journal</span>
          </div>
          <span className="text-sm text-zinc-500">{overallProgress}% Complete</span>
        </div>

        {/* Exercise Cards */}
        <div className="space-y-4">
          {exercises.map((ex, index) => (
            <ExerciseJournalCard
              key={ex.exercise.id}
              exercise={ex.exercise}
              config={{
                ...ex.config,
                sets: targetSets.get(index) || ex.config.sets,
              }}
              lastPerformance={ex.lastPerformance}
              completedSets={exerciseSets.get(index) || []}
              onSetComplete={(setIndex, set) => handleSetComplete(index, setIndex, set)}
              onAddSet={() => handleAddSet(index)}
              onSwapRequest={() => setSwapExerciseIndex(index)}
              mediaGender={mediaGender}
              isDynamicExercise={hasDynamicExercises}
            />
          ))}
        </div>
      </div>

      {/* Fixed Bottom Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 px-4 pb-safe pt-4 bg-black/90 backdrop-blur-lg border-t border-zinc-800">
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <div className="flex items-center gap-4">
              <div>
                <p className="text-xs text-zinc-500">Sets</p>
                <p className="text-sm text-sky-400 font-medium tabular-nums">{totalCompletedSets}/{totalTargetSets}</p>
              </div>
              {totalVolume > 0 && (
                <div>
                  <p className="text-xs text-zinc-500">Volume</p>
                  <p className="text-sm text-amber-400 font-medium tabular-nums">{formattedVolume} lbs</p>
                </div>
              )}
              {sessionPRs.size > 0 && (
                <div>
                  <p className="text-xs text-zinc-500">PRs</p>
                  <p className="text-sm text-emerald-400 font-medium flex items-center gap-1">
                    <Trophy className="h-3 w-3" />
                    {sessionPRs.size}
                  </p>
                </div>
              )}
            </div>
          </div>
          <button
            onClick={handleFinish}
            className={cn(
              'flex h-14 w-14 items-center justify-center rounded-full text-white active:scale-95 transition-transform',
              overallProgress === 100 ? 'bg-emerald-500' : 'bg-zinc-700'
            )}
          >
            <Trophy className="h-6 w-6" />
          </button>
        </div>
      </div>

      {/* Rest Timer */}
      {showRestTimer && (
        <RestTimer
          initialSeconds={restDuration}
          exerciseName={exercises[currentRestExerciseIndex].exercise.name}
          nextSetNumber={currentRestSetNumber}
          totalSets={targetSets.get(currentRestExerciseIndex) || exercises[currentRestExerciseIndex].config.sets}
          onComplete={handleRestComplete}
          onSkip={handleRestComplete}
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

      {/* PR Celebration Modal */}
      {prCelebration && (
        <PRCelebration
          exerciseName={prCelebration.exerciseName}
          newWeight={prCelebration.newWeight}
          previousWeight={prCelebration.previousWeight}
          reps={prCelebration.reps}
          onClose={() => setPrCelebration(null)}
        />
      )}

      {/* Exit confirmation */}
      {showExitConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-6">
          <div className="w-full max-w-sm rounded-2xl bg-zinc-900 border border-zinc-800 p-6">
            <h3 className="text-lg font-semibold text-white mb-2">End workout?</h3>
            <p className="text-sm text-zinc-400 mb-6">
              You have logged sets. Ending now will save your progress.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowExitConfirm(false)}
                className="flex-1 py-3 rounded-xl border border-zinc-700 text-zinc-300 font-medium"
              >
                Continue
              </button>
              <button
                onClick={() => {
                  setShowExitConfirm(false);
                  handleFinish();
                }}
                className="flex-1 py-3 rounded-xl bg-sky-500 text-white font-medium"
              >
                End & Save
              </button>
            </div>
            <button
              onClick={() => router.push('/workout')}
              className="w-full mt-3 py-2 text-sm text-red-400"
            >
              Discard & Exit
            </button>
          </div>
        </div>
      )}
    </>
  );
}
