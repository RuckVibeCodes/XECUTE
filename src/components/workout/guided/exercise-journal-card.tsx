'use client';

import { useState, useMemo } from 'react';
import { Shuffle, Plus, ClipboardList, ExternalLink, ChevronDown, Check, Play, Trophy } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SetInputModal } from './set-input-modal';
import { ExerciseDetailModal } from './exercise-detail-modal';
import type { Exercise, WorkoutExercise, ExerciseSet } from '@/lib/types';
import type { Gender } from '@/lib/exercises/musclewiki';

interface ExerciseJournalCardProps {
  exercise: Exercise;
  config: WorkoutExercise;
  lastPerformance?: { sets: ExerciseSet[] } | null;
  completedSets: ExerciseSet[];
  onSetComplete: (setIndex: number, set: ExerciseSet) => void;
  onAddSet: () => void;
  onSwapRequest?: () => void;
  mediaGender?: Gender;
  isDynamicExercise?: boolean;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
}

export function ExerciseJournalCard({
  exercise,
  config,
  lastPerformance,
  completedSets,
  onSetComplete,
  onAddSet,
  onSwapRequest,
  mediaGender = 'male',
  isDynamicExercise = false,
  isExpanded = true,
  onToggleExpand,
}: ExerciseJournalCardProps) {
  const [editingSetIndex, setEditingSetIndex] = useState<number | null>(null);
  const [showExerciseDetail, setShowExerciseDetail] = useState(false);

  // Calculate PR and estimated 1RM from last performance
  const prWeight = lastPerformance?.sets.reduce((max, s) => Math.max(max, s.weight || 0), 0) || null;
  const estimated1RM = prWeight ? Math.round(prWeight * (1 + 0.0333 * 8)) : null; // Epley formula estimate

  // Check if user hit a new PR in current session
  const sessionMaxWeight = useMemo(() => {
    return completedSets.reduce((max, s) => Math.max(max, s.weight || 0), 0);
  }, [completedSets]);

  const isNewPR = sessionMaxWeight > 0 && (!prWeight || sessionMaxWeight > prWeight);
  const prDifference = isNewPR && prWeight ? sessionMaxWeight - prWeight : 0;

  // Generate set rows (target sets + any extra logged sets)
  const totalSets = Math.max(config.sets, completedSets.length);
  const setRows = Array.from({ length: totalSets }, (_, i) => ({
    setNumber: i + 1,
    completed: completedSets[i] || null,
    isLogged: !!completedSets[i],
  }));

  const handleSetSave = (set: ExerciseSet) => {
    if (editingSetIndex !== null) {
      onSetComplete(editingSetIndex, set);
      setEditingSetIndex(null);
    }
  };

  const completionPercent = Math.round((completedSets.length / config.sets) * 100);

  return (
    <>
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/80 overflow-hidden">
        {/* Exercise Header */}
        <div className="p-4">
          <div className="flex gap-3">
            {/* Thumbnail with Play Button */}
            <button
              onClick={() => setShowExerciseDetail(true)}
              className="relative h-16 w-16 flex-shrink-0 rounded-lg overflow-hidden bg-zinc-800 group"
            >
              {/* Video thumbnail */}
              <video
                src={
                  exercise.videoUrl
                    ? `/api/exercise-media?url=${encodeURIComponent(exercise.videoUrl)}`
                    : `/api/exercise-media?exercise=${exercise.id}&type=video&gender=${mediaGender}`
                }
                className="absolute inset-0 h-full w-full object-cover"
                muted
                playsInline
                preload="metadata"
              />
              {/* Dark overlay with play icon */}
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center group-active:bg-black/60 transition-colors">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm">
                  <Play className="h-4 w-4 text-white fill-white" />
                </div>
              </div>
            </button>

            {/* Exercise Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-white truncate">{exercise.name}</h3>
                {isNewPR && (
                  <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 text-xs font-medium animate-in fade-in zoom-in duration-300">
                    <Trophy className="h-3 w-3" />
                    NEW PR!
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                <span className="px-2 py-0.5 rounded bg-zinc-800 text-xs text-zinc-400">
                  {exercise.equipment || 'Bodyweight'}
                </span>
                {isNewPR ? (
                  <span className="text-xs text-amber-400 font-medium">
                    {sessionMaxWeight} lbs {prDifference > 0 && `(+${prDifference})`}
                  </span>
                ) : prWeight && prWeight > 0 ? (
                  <span className="text-xs text-zinc-500">
                    PR <span className="text-amber-400 font-medium">{prWeight} lbs</span>
                  </span>
                ) : null}
                {estimated1RM && estimated1RM > 0 && !isNewPR && (
                  <span className="text-xs text-zinc-500">
                    • 1RM <span className="text-zinc-400">{estimated1RM} lbs</span>
                  </span>
                )}
              </div>
            </div>

            {/* Expand/Collapse */}
            {onToggleExpand && (
              <button
                onClick={onToggleExpand}
                className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-500 hover:text-white"
              >
                <ChevronDown className={cn('h-5 w-5 transition-transform', isExpanded && 'rotate-180')} />
              </button>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2 mt-3 overflow-x-auto pb-1 -mx-1 px-1">
            {onSwapRequest && (isDynamicExercise || (config.alternatives && config.alternatives.length > 0)) && (
              <button
                onClick={onSwapRequest}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-800 text-xs text-zinc-300 hover:bg-zinc-700 whitespace-nowrap"
              >
                <Shuffle className="h-3.5 w-3.5" />
                Swap
              </button>
            )}
            <button
              onClick={onAddSet}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-800 text-xs text-zinc-300 hover:bg-zinc-700 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Set
            </button>
            <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-800 text-xs text-zinc-300 hover:bg-zinc-700 whitespace-nowrap">
              <ClipboardList className="h-3.5 w-3.5" />
              History
            </button>
            <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-800 text-xs text-zinc-300 hover:bg-zinc-700 whitespace-nowrap">
              <ExternalLink className="h-3.5 w-3.5" />
              Notes
            </button>
          </div>
        </div>

        {/* Sets Table */}
        {isExpanded && (
          <div className="border-t border-zinc-800">
            {/* Table Header */}
            <div className="grid grid-cols-5 gap-2 px-4 py-2 text-xs text-zinc-500 uppercase tracking-wide">
              <div className="text-sky-400">Set</div>
              <div>Previous</div>
              <div className="text-center">Reps</div>
              <div className="text-center">Weight</div>
              <div className="text-center">
                <Check className="h-3.5 w-3.5 mx-auto" />
              </div>
            </div>

            {/* Set Rows */}
            {setRows.map((row, index) => {
              const previousSet = lastPerformance?.sets[index];
              const isCompleted = row.isLogged;
              const beatPrevious = isCompleted && previousSet &&
                (row.completed?.weight || 0) > (previousSet.weight || 0);

              return (
                <button
                  key={index}
                  onClick={() => setEditingSetIndex(index)}
                  className={cn(
                    'grid grid-cols-5 gap-2 px-4 py-3 w-full text-left border-t border-zinc-800/50 transition-colors',
                    beatPrevious
                      ? 'bg-amber-500/10'
                      : isCompleted
                        ? 'bg-sky-500/5'
                        : 'hover:bg-zinc-800/50 active:bg-zinc-800'
                  )}
                >
                  {/* Set Number */}
                  <div className="flex items-center">
                    <span
                      className={cn(
                        'flex h-7 w-7 items-center justify-center rounded-full text-sm font-medium',
                        beatPrevious
                          ? 'bg-amber-500 text-white'
                          : isCompleted
                            ? 'bg-sky-500 text-white'
                            : 'border border-zinc-700 text-zinc-400'
                      )}
                    >
                      {beatPrevious ? <Trophy className="h-3.5 w-3.5" /> : row.setNumber}
                    </span>
                  </div>

                  {/* Previous */}
                  <div className="flex items-center text-sm text-zinc-500">
                    {previousSet ? `${previousSet.weight}×${previousSet.reps}` : '—'}
                  </div>

                  {/* Reps */}
                  <div className="flex items-center justify-center">
                    <span
                      className={cn(
                        'px-3 py-1 rounded-lg text-sm font-medium',
                        isCompleted
                          ? 'bg-zinc-800 text-white'
                          : 'bg-zinc-800/50 text-zinc-500'
                      )}
                    >
                      {row.completed?.reps || config.reps}
                    </span>
                  </div>

                  {/* Weight */}
                  <div className="flex items-center justify-center">
                    <span
                      className={cn(
                        'px-3 py-1 rounded-lg text-sm font-medium',
                        isCompleted
                          ? 'bg-zinc-800 text-white'
                          : 'bg-zinc-800/50 text-zinc-500'
                      )}
                    >
                      {row.completed?.weight || previousSet?.weight || '—'}
                      {(row.completed?.weight || previousSet?.weight) && (
                        <span className="text-zinc-500 ml-0.5">lb</span>
                      )}
                    </span>
                  </div>

                  {/* Completion Check */}
                  <div className="flex items-center justify-center">
                    {isCompleted ? (
                      <div className="flex h-6 w-6 items-center justify-center rounded-full bg-sky-500">
                        <Check className="h-4 w-4 text-white" />
                      </div>
                    ) : (
                      <div className="h-6 w-6 rounded-full border-2 border-zinc-700" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Completion Footer */}
        <div className="px-4 py-3 border-t border-zinc-800 bg-zinc-900/50">
          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-500">
              {completedSets.length} of {config.sets} sets completed
            </span>
            <span className={cn(
              'text-xs font-medium',
              completionPercent === 100 ? 'text-emerald-400' : 'text-zinc-400'
            )}>
              {completionPercent}%
            </span>
          </div>
          {/* Progress bar */}
          <div className="mt-2 h-1 rounded-full bg-zinc-800 overflow-hidden">
            <div
              className={cn(
                'h-full transition-all duration-300',
                completionPercent === 100 ? 'bg-emerald-500' : 'bg-sky-500'
              )}
              style={{ width: `${completionPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Set Input Modal */}
      {editingSetIndex !== null && (
        <SetInputModal
          setNumber={editingSetIndex + 1}
          totalSets={totalSets}
          targetReps={config.reps}
          lastPerformance={lastPerformance?.sets[editingSetIndex] || null}
          onSave={handleSetSave}
          onClose={() => setEditingSetIndex(null)}
        />
      )}

      {/* Exercise Detail Modal */}
      {showExerciseDetail && (
        <ExerciseDetailModal
          exercise={exercise}
          gender={mediaGender}
          onClose={() => setShowExerciseDetail(false)}
        />
      )}
    </>
  );
}
