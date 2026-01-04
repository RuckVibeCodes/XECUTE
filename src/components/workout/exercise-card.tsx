'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp, Info, RefreshCw, Plus, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Exercise, WorkoutExercise, ExerciseSet } from '@/lib/types';
import { RPE_GUIDE } from '@/lib/types';
import { ExerciseMedia } from './exercise-media';
import type { Gender } from '@/lib/exercises/musclewiki';

interface ExerciseCardProps {
  exercise: Exercise;
  config: WorkoutExercise;
  exerciseNumber: number;
  totalExercises: number;
  lastPerformance?: { sets: ExerciseSet[] } | null;
  isActive: boolean;
  isCompleted: boolean;
  onComplete: (sets: ExerciseSet[]) => void;
  onSwapRequest?: () => void;
  mediaGender?: Gender;
  isDynamicExercise?: boolean; // True if from MuscleWiki API
}

export function ExerciseCard({
  exercise,
  config,
  exerciseNumber,
  // totalExercises - available in props if needed for progress display
  lastPerformance,
  isActive,
  isCompleted,
  onComplete,
  onSwapRequest,
  mediaGender = 'male',
  isDynamicExercise = false,
}: ExerciseCardProps) {
  const [expanded, setExpanded] = useState(isActive);
  const [sets, setSets] = useState<ExerciseSet[]>(() => {
    // Initialize sets based on config
    const initialSets: ExerciseSet[] = [];
    for (let i = 0; i < config.sets; i++) {
      initialSets.push({
        weight: lastPerformance?.sets[i]?.weight ?? null,
        reps: 0,
        rpe: null,
      });
    }
    return initialSets;
  });

  const updateSet = (index: number, field: keyof ExerciseSet, value: number | null) => {
    const newSets = [...sets];
    newSets[index] = { ...newSets[index], [field]: value };
    setSets(newSets);
  };

  const addSet = () => {
    // Copy weight from the last set if available
    const lastSet = sets[sets.length - 1];
    setSets([
      ...sets,
      {
        weight: lastSet?.weight ?? null,
        reps: 0,
        rpe: null,
      },
    ]);
  };

  const removeSet = (index: number) => {
    if (sets.length <= 1) return; // Keep at least one set
    setSets(sets.filter((_, i) => i !== index));
  };

  const handleComplete = () => {
    onComplete(sets);
  };

  // Get suggestion based on last performance
  const getSuggestion = (): string | null => {
    if (!lastPerformance || lastPerformance.sets.length === 0) {
      return `First time? Start light and add weight until RPE ${config.targetRPE}.`;
    }

    const lastWeight = lastPerformance.sets[0].weight;
    const lastReps = lastPerformance.sets.map((s) => s.reps);
    const allHitTarget = lastReps.every((r) => r >= parseInt(config.reps.split('-')[1] || config.reps));

    if (allHitTarget && lastWeight) {
      return `Hit all reps last time at ${lastWeight}lb. Try ${lastWeight + 5}lb today.`;
    }

    if (lastWeight) {
      return `Last time: ${lastWeight}lb × ${lastReps.join(', ')} reps. Try to match or beat.`;
    }

    return null;
  };

  const suggestion = getSuggestion();

  return (
    <div
      className={cn(
        'rounded-xl border transition-all',
        isActive
          ? 'border-sky-500/50 bg-sky-900/10'
          : isCompleted
          ? 'border-green-500/30 bg-green-900/10 opacity-60'
          : 'border-zinc-800 bg-zinc-900/50'
      )}
    >
      {/* Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex w-full items-center justify-between p-4"
      >
        <div className="flex items-center gap-3">
          <div
            className={cn(
              'flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold',
              isCompleted
                ? 'bg-green-500/20 text-green-400'
                : isActive
                ? 'bg-sky-500/20 text-sky-400'
                : 'bg-zinc-800 text-zinc-400'
            )}
          >
            {isCompleted ? '✓' : exerciseNumber}
          </div>
          <div className="text-left">
            <p className={cn('font-medium', isCompleted ? 'text-zinc-400' : 'text-white')}>
              {exercise.name}
            </p>
            <p className="text-sm text-zinc-500">
              {config.sets} × {config.reps} @ RPE {config.targetRPE}
            </p>
          </div>
        </div>

        {expanded ? (
          <ChevronUp className="h-5 w-5 text-zinc-500" />
        ) : (
          <ChevronDown className="h-5 w-5 text-zinc-500" />
        )}
      </button>

      {/* Expanded content */}
      {expanded && (
        <div className="border-t border-zinc-800 p-4 space-y-4">
          {/* Exercise demonstration video/image */}
          <ExerciseMedia
            exerciseId={exercise.id}
            exerciseName={exercise.name}
            gender={mediaGender}
            directVideoUrl={exercise.videoUrl}
          />

          {/* Suggestion */}
          {suggestion && (
            <div className="flex items-start gap-2 rounded-lg bg-zinc-800/50 p-3 text-sm">
              <Info className="h-4 w-4 shrink-0 text-sky-400 mt-0.5" />
              <p className="text-zinc-300">{suggestion}</p>
            </div>
          )}

          {/* Exercise Instructions */}
          {exercise.instructions && exercise.instructions.length > 0 && (
            <details className="text-sm">
              <summary className="cursor-pointer text-zinc-500 hover:text-zinc-400">
                How to Perform
              </summary>
              <ol className="mt-2 space-y-2 text-xs text-zinc-400 list-decimal list-inside">
                {exercise.instructions.map((step, index) => (
                  <li key={index} className="leading-relaxed">
                    {step}
                  </li>
                ))}
              </ol>
            </details>
          )}

          {/* Notes */}
          {config.notes && (
            <p className="text-sm text-zinc-400 italic">{config.notes}</p>
          )}

          {/* Set inputs */}
          <div className="space-y-2">
            <div className="grid grid-cols-[auto_1fr_1fr_1fr_auto] gap-2 text-center text-xs text-zinc-500">
              <span className="w-10">Set</span>
              <span>Weight</span>
              <span>Reps</span>
              <span>RPE</span>
              <span className="w-8"></span>
            </div>

            {sets.map((set, index) => (
              <div key={index} className="grid grid-cols-[auto_1fr_1fr_1fr_auto] gap-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-800 text-sm font-medium text-zinc-400">
                  {index + 1}
                </div>
                <input
                  type="number"
                  inputMode="numeric"
                  value={set.weight ?? ''}
                  onChange={(e) =>
                    updateSet(index, 'weight', e.target.value ? parseInt(e.target.value) : null)
                  }
                  placeholder="—"
                  className="h-10 rounded-lg border border-zinc-700 bg-zinc-800 text-center text-white focus:border-sky-500 focus:outline-none"
                />
                <input
                  type="number"
                  inputMode="numeric"
                  value={set.reps || ''}
                  onChange={(e) =>
                    updateSet(index, 'reps', parseInt(e.target.value) || 0)
                  }
                  placeholder="—"
                  className="h-10 rounded-lg border border-zinc-700 bg-zinc-800 text-center text-white focus:border-sky-500 focus:outline-none"
                />
                <select
                  value={set.rpe ?? ''}
                  onChange={(e) =>
                    updateSet(index, 'rpe', e.target.value ? parseInt(e.target.value) : null)
                  }
                  className="h-10 rounded-lg border border-zinc-700 bg-zinc-800 text-center text-white focus:border-sky-500 focus:outline-none appearance-none"
                >
                  <option value="">—</option>
                  {[6, 7, 8, 9, 10].map((rpe) => (
                    <option key={rpe} value={rpe}>
                      {rpe}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => removeSet(index)}
                  disabled={sets.length <= 1}
                  className={cn(
                    "flex h-10 w-8 items-center justify-center rounded-lg transition-colors",
                    sets.length <= 1
                      ? "text-zinc-700 cursor-not-allowed"
                      : "text-zinc-500 hover:bg-zinc-800 hover:text-red-400"
                  )}
                  title="Remove set"
                >
                  <Minus className="h-4 w-4" />
                </button>
              </div>
            ))}

            {/* Add set button */}
            <button
              onClick={addSet}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-zinc-700 py-2 text-sm text-zinc-500 hover:border-zinc-600 hover:text-zinc-400 transition-colors"
            >
              <Plus className="h-4 w-4" />
              Add Set
            </button>
          </div>

          {/* RPE guide */}
          <details className="text-sm">
            <summary className="cursor-pointer text-zinc-500 hover:text-zinc-400">
              RPE Guide
            </summary>
            <div className="mt-2 space-y-1 text-xs text-zinc-400">
              {Object.entries(RPE_GUIDE).map(([rpe, info]) => (
                <div key={rpe} className="flex gap-2">
                  <span className="font-medium text-zinc-300">RPE {rpe}:</span>
                  <span>{info.description}</span>
                </div>
              ))}
            </div>
          </details>

          {/* Actions */}
          <div className="flex gap-2">
            {/* Show swap button for dynamic exercises or when static alternatives exist */}
            {onSwapRequest && (isDynamicExercise || (config.alternatives && config.alternatives.length > 0)) && (
              <button
                onClick={onSwapRequest}
                className="flex items-center gap-1 rounded-lg border border-zinc-700 px-3 py-2 text-sm text-zinc-400 hover:border-zinc-600 hover:text-zinc-300"
              >
                <RefreshCw className="h-4 w-4" />
                Swap
              </button>
            )}

            {!isCompleted && (
              <button
                onClick={handleComplete}
                className="flex-1 rounded-lg bg-sky-600 py-2 font-medium text-white hover:bg-sky-500 tap-scale"
              >
                Complete Exercise
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
