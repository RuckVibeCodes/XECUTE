'use client';

import { useState, useEffect } from 'react';
import { X, Check, Search, Dumbbell, Loader2, ArrowDown, ArrowUp, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Exercise, TrainingLocation } from '@/lib/types';
import { getAlternatives, searchExercises, getExerciseById } from '@/lib/exercises/database';
import { getAlternativeExercises, type AlternativeExercise } from '@/lib/actions/workouts';

interface ExerciseSwapProps {
  currentExercise: Exercise;
  alternatives?: string[];
  location: TrainingLocation;
  userEquipment?: string; // 'bodyweight' | 'home_basic' | 'home_full' | 'gym'
  onSwap: (newExerciseId: string, newExercise?: AlternativeExercise) => Promise<void>;
  onClose: () => void;
  isDynamicExercise?: boolean; // True if exercise came from MuscleWiki API
}

type DifficultyFilter = 'all' | 'easier' | 'same' | 'harder';

export function ExerciseSwap({
  currentExercise,
  alternatives,
  location,
  userEquipment,
  onSwap,
  onClose,
  isDynamicExercise = false,
}: ExerciseSwapProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedExercise, setSelectedExercise] = useState<AlternativeExercise | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingAlternatives, setIsLoadingAlternatives] = useState(false);
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>('all');
  const [dynamicAlternatives, setDynamicAlternatives] = useState<AlternativeExercise[]>([]);

  // Get static alternatives (for static exercises)
  const staticAlternatives = alternatives
    ? alternatives
        .map((id) => getExerciseById(id))
        .filter((e): e is Exercise => e !== undefined)
    : getAlternatives(currentExercise.id, location, 5);

  // Fetch dynamic alternatives from MuscleWiki
  useEffect(() => {
    if (isDynamicExercise && currentExercise.primaryMuscles[0]) {
      setIsLoadingAlternatives(true);
      const difficultyOption = difficultyFilter === 'all' ? undefined : difficultyFilter;

      getAlternativeExercises(
        currentExercise.id,
        currentExercise.primaryMuscles[0],
        {
          userEquipment,
          difficulty: difficultyOption,
          limit: 15
        }
      )
        .then((alts) => {
          setDynamicAlternatives(alts);
        })
        .finally(() => {
          setIsLoadingAlternatives(false);
        });
    }
  }, [isDynamicExercise, currentExercise.id, currentExercise.primaryMuscles, difficultyFilter, userEquipment]);

  // Search functionality for dynamic exercises
  const [searchResults, setSearchResults] = useState<AlternativeExercise[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    if (!isDynamicExercise || searchQuery.length < 2) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const { fetchExercises } = await import('@/lib/exercises/musclewiki-api');
        const results = await fetchExercises({ name: searchQuery });
        setSearchResults(
          results.slice(0, 10).map((e) => ({
            id: `mw_${e.id}`,
            name: e.name,
            equipment: e.equipment || null,
            primaryMuscle: e.target,
            difficulty: e.difficulty || 'Intermediate',
            videoUrl: e.videoUrl,
            instructions: e.instructions || [],
          }))
        );
      } catch {
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, isDynamicExercise]);

  // For static exercises, use local search
  const staticSearchResults = searchQuery.length >= 2
    ? searchExercises(searchQuery).slice(0, 10)
    : [];

  // Determine what to display
  const displayExercises: (Exercise | AlternativeExercise)[] = isDynamicExercise
    ? searchQuery.length >= 2
      ? searchResults
      : dynamicAlternatives
    : searchQuery.length >= 2
      ? staticSearchResults
      : staticAlternatives;

  const handleSelect = (id: string, exercise?: AlternativeExercise) => {
    setSelectedId(id);
    setSelectedExercise(exercise || null);
  };

  const handleConfirm = async () => {
    if (!selectedId) return;

    setIsLoading(true);
    try {
      await onSwap(selectedId, selectedExercise || undefined);
      onClose();
    } finally {
      setIsLoading(false);
    }
  };

  const getDifficultyIcon = (filter: DifficultyFilter) => {
    switch (filter) {
      case 'easier':
        return <ArrowDown className="h-3 w-3" />;
      case 'harder':
        return <ArrowUp className="h-3 w-3" />;
      default:
        return <Minus className="h-3 w-3" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center">
      <div className="w-full max-w-md rounded-t-2xl bg-zinc-900 sm:rounded-2xl max-h-[85vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 p-4 shrink-0">
          <h2 className="text-lg font-bold text-white">Swap Exercise</h2>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Current exercise */}
        <div className="border-b border-zinc-800 p-4 shrink-0">
          <p className="text-xs text-zinc-500 uppercase tracking-wide">Current</p>
          <p className="mt-1 font-medium text-white">{currentExercise.name}</p>
          <div className="mt-1 flex flex-wrap gap-1">
            {currentExercise.primaryMuscles.map((muscle) => (
              <span
                key={muscle}
                className="rounded-full bg-zinc-800 px-2 py-0.5 text-xs text-zinc-400"
              >
                {muscle}
              </span>
            ))}
            {currentExercise.equipment && (
              <span className="rounded-full bg-sky-900/30 px-2 py-0.5 text-xs text-sky-400">
                {currentExercise.equipment}
              </span>
            )}
          </div>
        </div>

        {/* Filters (for dynamic exercises) */}
        {isDynamicExercise && (
          <div className="border-b border-zinc-800 p-3 shrink-0 space-y-3">
            {/* Equipment indicator */}
            {userEquipment && (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-zinc-500">Your equipment:</span>
                <span className="rounded-full bg-emerald-900/30 px-2 py-0.5 text-emerald-400 capitalize">
                  {userEquipment === 'home_basic' ? 'Home (Basic)' :
                   userEquipment === 'home_full' ? 'Home (Full)' :
                   userEquipment.charAt(0).toUpperCase() + userEquipment.slice(1)}
                </span>
              </div>
            )}

            {/* Difficulty filter */}
            <div>
              <p className="text-xs text-zinc-500 mb-2">Filter by difficulty:</p>
              <div className="flex flex-wrap gap-2">
                {(['all', 'easier', 'same', 'harder'] as DifficultyFilter[]).map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setDifficultyFilter(filter)}
                    className={cn(
                      'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                      difficultyFilter === filter
                        ? 'bg-sky-600 text-white'
                        : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white'
                    )}
                  >
                    {filter !== 'all' && getDifficultyIcon(filter)}
                    {filter.charAt(0).toUpperCase() + filter.slice(1)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Search */}
        <div className="p-4 shrink-0">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search exercises..."
              className="w-full rounded-lg border border-zinc-700 bg-zinc-800 py-2 pl-10 pr-4 text-white placeholder:text-zinc-500 focus:border-sky-500 focus:outline-none"
            />
            {isSearching && (
              <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-zinc-500" />
            )}
          </div>
        </div>

        {/* Exercise list */}
        <div className="flex-1 overflow-y-auto px-4 pb-4 min-h-0">
          {isLoadingAlternatives ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-zinc-500" />
            </div>
          ) : displayExercises.length === 0 ? (
            <div className="py-8 text-center text-zinc-500">
              {searchQuery.length >= 2
                ? 'No exercises found'
                : isDynamicExercise
                  ? 'No alternatives available'
                  : 'Type to search for exercises'}
            </div>
          ) : (
            <div className="space-y-2">
              {!searchQuery && (
                <p className="text-xs text-zinc-500 uppercase tracking-wide mb-2">
                  {isDynamicExercise ? 'Same Muscle Group' : 'Suggested Alternatives'}
                </p>
              )}
              {displayExercises.map((exercise) => {
                const exerciseId = exercise.id;
                const exerciseName = exercise.name;
                const equipment = exercise.equipment;
                const primaryMuscle = 'primaryMuscle' in exercise
                  ? (exercise as AlternativeExercise).primaryMuscle
                  : (exercise as Exercise).primaryMuscles[0];
                const difficulty = 'difficulty' in exercise
                  ? (exercise as AlternativeExercise).difficulty
                  : (exercise as Exercise).level;

                return (
                  <button
                    key={exerciseId}
                    onClick={() => handleSelect(
                      exerciseId,
                      'primaryMuscle' in exercise ? exercise as AlternativeExercise : undefined
                    )}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-all',
                      selectedId === exerciseId
                        ? 'border-sky-500 bg-sky-900/20'
                        : 'border-zinc-700 hover:border-zinc-600'
                    )}
                  >
                    <div
                      className={cn(
                        'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg',
                        selectedId === exerciseId ? 'bg-sky-500/20' : 'bg-zinc-800'
                      )}
                    >
                      {selectedId === exerciseId ? (
                        <Check className="h-5 w-5 text-sky-400" />
                      ) : (
                        <Dumbbell className="h-5 w-5 text-zinc-400" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-white truncate">{exerciseName}</p>
                      <div className="flex items-center gap-2 text-xs text-zinc-500">
                        <span>{equipment || 'Bodyweight'}</span>
                        {primaryMuscle && (
                          <>
                            <span>•</span>
                            <span className="capitalize">{primaryMuscle}</span>
                          </>
                        )}
                        {difficulty && (
                          <>
                            <span>•</span>
                            <span className="capitalize">{difficulty}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="border-t border-zinc-800 p-4 shrink-0">
          <button
            onClick={handleConfirm}
            disabled={!selectedId || isLoading}
            className={cn(
              'flex w-full items-center justify-center gap-2 rounded-xl py-3 font-medium transition-all',
              selectedId
                ? 'bg-sky-600 text-white hover:bg-sky-500'
                : 'bg-zinc-800 text-zinc-500'
            )}
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              'Confirm Swap'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
