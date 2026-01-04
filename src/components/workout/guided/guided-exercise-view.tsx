'use client';

import { useState } from 'react';
import { ChevronRight, Info, Play, Check, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SetInputModal } from './set-input-modal';
import { ExerciseMedia } from '../exercise-media';
import type { Exercise, WorkoutExercise, ExerciseSet } from '@/lib/types';
import type { Gender } from '@/lib/exercises/musclewiki';

interface GuidedExerciseViewProps {
  exercise: Exercise;
  config: WorkoutExercise;
  exerciseNumber: number;
  totalExercises: number;
  lastPerformance?: { sets: ExerciseSet[] } | null;
  completedSets: ExerciseSet[];
  onSetComplete: (set: ExerciseSet) => void;
  onExerciseComplete: () => void;
  onSwapRequest?: () => void;
  mediaGender?: Gender;
  isDynamicExercise?: boolean;
}

export function GuidedExerciseView({
  exercise,
  config,
  exerciseNumber,
  totalExercises,
  lastPerformance,
  completedSets,
  onSetComplete,
  onExerciseComplete,
  onSwapRequest,
  mediaGender = 'male',
  isDynamicExercise = false,
}: GuidedExerciseViewProps) {
  const [showSetInput, setShowSetInput] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);

  const currentSetNumber = completedSets.length + 1;
  const allSetsComplete = completedSets.length >= config.sets;

  const handleSetSave = (set: ExerciseSet) => {
    onSetComplete(set);
    setShowSetInput(false);
  };

  // Calculate total volume for completed sets
  const totalVolume = completedSets.reduce((sum, set) => {
    return sum + (set.weight || 0) * set.reps;
  }, 0);

  return (
    <>
      <div className="flex flex-col min-h-screen bg-black">
        {/* Exercise Video/Image - Full width, auto height */}
        <div className="relative w-full aspect-video bg-zinc-900">
          <ExerciseMedia
            exerciseId={exercise.id}
            exerciseName={exercise.name}
            gender={mediaGender}
            directVideoUrl={exercise.videoUrl}
            fullWidth
          />

          {/* Exercise number badge */}
          <div className="absolute top-4 left-4 flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-sm">
            <span className="text-sm font-medium text-white">
              {exerciseNumber} / {totalExercises}
            </span>
          </div>

          {/* Swap button */}
          {onSwapRequest && (isDynamicExercise || (config.alternatives && config.alternatives.length > 0)) && (
            <button
              onClick={onSwapRequest}
              className="absolute top-4 right-4 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-sm text-zinc-300 hover:text-white"
            >
              <RefreshCw className="h-4 w-4" />
              <span className="text-sm">Swap</span>
            </button>
          )}
        </div>

        {/* Exercise Info */}
        <div className="flex-1 px-5 py-6">
          {/* Exercise name and target */}
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-white mb-1">{exercise.name}</h1>
            <p className="text-zinc-400">
              {config.sets} sets × {config.reps} reps
              {config.targetRPE && <span className="text-zinc-500"> @ RPE {config.targetRPE}</span>}
            </p>
          </div>

          {/* Last performance hint */}
          {lastPerformance && lastPerformance.sets.length > 0 && (
            <div className="mb-6 flex items-start gap-3 p-4 rounded-2xl bg-zinc-900/80 border border-zinc-800">
              <Info className="h-5 w-5 text-sky-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-zinc-200">Last workout</p>
                <p className="text-sm text-zinc-400 mt-0.5">
                  {lastPerformance.sets.map((s, i) => (
                    <span key={i}>
                      {s.weight}×{s.reps}
                      {i < lastPerformance.sets.length - 1 && ', '}
                    </span>
                  ))}
                </p>
              </div>
            </div>
          )}

          {/* Instructions toggle */}
          {exercise.instructions && exercise.instructions.length > 0 && (
            <button
              onClick={() => setShowInstructions(!showInstructions)}
              className="w-full mb-6 flex items-center justify-between p-4 rounded-2xl bg-zinc-900/80 border border-zinc-800 text-left"
            >
              <span className="text-sm font-medium text-zinc-300">How to perform</span>
              <ChevronRight className={cn(
                "h-5 w-5 text-zinc-500 transition-transform",
                showInstructions && "rotate-90"
              )} />
            </button>
          )}

          {showInstructions && (
            <div className="mb-6 p-4 rounded-2xl bg-zinc-900/50 border border-zinc-800">
              <ol className="space-y-3 text-sm text-zinc-400 list-decimal list-inside">
                {exercise.instructions.map((step, index) => (
                  <li key={index} className="leading-relaxed">
                    {step}
                  </li>
                ))}
              </ol>
            </div>
          )}

          {/* Sets progress */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-medium text-zinc-400">Sets</p>
              {totalVolume > 0 && (
                <p className="text-sm text-zinc-500">{totalVolume.toLocaleString()} lbs total</p>
              )}
            </div>

            <div className="grid grid-cols-4 gap-2">
              {Array.from({ length: config.sets }).map((_, index) => {
                const setData = completedSets[index];
                const isCompleted = !!setData;
                const isCurrent = index === completedSets.length;

                return (
                  <button
                    key={index}
                    onClick={() => isCurrent && setShowSetInput(true)}
                    disabled={!isCurrent}
                    className={cn(
                      'flex flex-col items-center justify-center p-3 rounded-xl border transition-all',
                      isCompleted
                        ? 'border-emerald-500/30 bg-emerald-500/10'
                        : isCurrent
                        ? 'border-sky-500 bg-sky-500/10 active:scale-95'
                        : 'border-zinc-800 bg-zinc-900/50 opacity-40'
                    )}
                  >
                    {isCompleted ? (
                      <>
                        <Check className="h-5 w-5 text-emerald-400 mb-1" />
                        <span className="text-xs text-emerald-400 font-medium">
                          {setData.weight}×{setData.reps}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className={cn(
                          'text-lg font-semibold',
                          isCurrent ? 'text-sky-400' : 'text-zinc-600'
                        )}>
                          {index + 1}
                        </span>
                        {isCurrent && (
                          <span className="text-xs text-sky-400">Tap to log</span>
                        )}
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom action */}
        <div className="px-5 pb-safe pt-4 border-t border-zinc-800 bg-black/80 backdrop-blur-lg">
          {allSetsComplete ? (
            <button
              onClick={onExerciseComplete}
              className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-emerald-500 text-white font-semibold text-lg active:scale-[0.98] transition-transform"
            >
              <Check className="h-5 w-5" />
              Complete Exercise
            </button>
          ) : (
            <button
              onClick={() => setShowSetInput(true)}
              className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-sky-500 text-white font-semibold text-lg active:scale-[0.98] transition-transform"
            >
              <Play className="h-5 w-5" />
              Log Set {currentSetNumber}
            </button>
          )}
        </div>
      </div>

      {/* Set Input Modal */}
      {showSetInput && (
        <SetInputModal
          setNumber={currentSetNumber}
          totalSets={config.sets}
          targetReps={config.reps}
          lastPerformance={lastPerformance?.sets[completedSets.length] || null}
          onSave={handleSetSave}
          onClose={() => setShowSetInput(false)}
        />
      )}
    </>
  );
}
