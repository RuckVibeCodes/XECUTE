'use client';

import Link from 'next/link';
import { Check, Clock, Dumbbell, Heart, Footprints, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { WorkoutTemplate } from '@/lib/types';

interface WeeklyWorkoutItem {
  id: string;
  workoutTemplateId: string | null;
  workoutName: string;
  workoutType: string;
  isPriority: boolean;
  completedAt: string | null;
  template: WorkoutTemplate | null;
}

interface WorkoutQueueProps {
  workouts: WeeklyWorkoutItem[];
  weekLabel: string;
}

// Get icon for workout type
function getWorkoutIcon(type: string) {
  switch (type) {
    case 'strength_priority':
    case 'strength_accessory':
      return Dumbbell;
    case 'cardio_liss':
    case 'cardio_hiit':
      return Heart;
    case 'active_recovery':
      return Footprints;
    default:
      return Dumbbell;
  }
}

// Get color for workout type
function getWorkoutColor(type: string, isPriority: boolean, isCompleted: boolean) {
  if (isCompleted) {
    return 'border-green-500/30 bg-green-900/20';
  }

  if (isPriority) {
    switch (type) {
      case 'strength_priority':
      case 'strength_accessory':
        return 'border-sky-500/30 bg-sky-900/20';
      default:
        return 'border-zinc-700 bg-zinc-900/50';
    }
  }

  switch (type) {
    case 'cardio_liss':
    case 'cardio_hiit':
      return 'border-orange-500/30 bg-orange-900/20';
    case 'active_recovery':
      return 'border-purple-500/30 bg-purple-900/20';
    default:
      return 'border-zinc-700 bg-zinc-900/50';
  }
}

// Get type label
function getTypeLabel(type: string): string {
  switch (type) {
    case 'strength_priority':
      return 'Strength';
    case 'strength_accessory':
      return 'Accessory';
    case 'cardio_liss':
      return 'LISS';
    case 'cardio_hiit':
      return 'HIIT';
    case 'active_recovery':
      return 'Recovery';
    default:
      return 'Workout';
  }
}

function WorkoutCard({ workout }: { workout: WeeklyWorkoutItem }) {
  const Icon = getWorkoutIcon(workout.workoutType);
  const isCompleted = !!workout.completedAt;
  const colorClass = getWorkoutColor(workout.workoutType, workout.isPriority, isCompleted);
  const typeLabel = getTypeLabel(workout.workoutType);

  return (
    <Link
      href={isCompleted ? '#' : `/workout/${workout.id}`}
      className={cn(
        'flex items-center gap-4 rounded-xl border p-4 transition-all tap-scale',
        colorClass,
        isCompleted ? 'opacity-60' : 'card-interactive'
      )}
    >
      {/* Status indicator */}
      <div
        className={cn(
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg',
          isCompleted
            ? 'bg-green-500/20'
            : workout.isPriority
            ? 'bg-sky-500/20'
            : 'bg-zinc-800'
        )}
      >
        {isCompleted ? (
          <Check className="h-5 w-5 text-green-400" />
        ) : (
          <Icon
            className={cn(
              'h-5 w-5',
              workout.isPriority ? 'text-sky-400' : 'text-zinc-400'
            )}
          />
        )}
      </div>

      {/* Workout info */}
      <div className="flex-1 min-w-0">
        <p className={cn('font-medium', isCompleted ? 'text-zinc-400' : 'text-white')}>
          {workout.workoutName}
        </p>
        <div className="flex items-center gap-2 text-sm text-zinc-500">
          <span>{typeLabel}</span>
          {workout.template && (
            <>
              <span>•</span>
              <Clock className="h-3 w-3" />
              <span>{workout.template.estimatedMinutes} min</span>
            </>
          )}
        </div>
      </div>

      {/* Arrow */}
      {!isCompleted && (
        <ChevronRight className="h-5 w-5 text-zinc-600" />
      )}
    </Link>
  );
}

export function WorkoutQueue({ workouts, weekLabel }: WorkoutQueueProps) {
  // Separate workouts by type
  const priorityWorkouts = workouts.filter((w) => w.isPriority);
  const cardioWorkouts = workouts.filter(
    (w) => !w.isPriority && (w.workoutType === 'cardio_liss' || w.workoutType === 'cardio_hiit')
  );
  const recoveryWorkouts = workouts.filter(
    (w) => !w.isPriority && w.workoutType === 'active_recovery'
  );

  // Count completed
  const completedCount = workouts.filter((w) => w.completedAt).length;
  const priorityCompleted = priorityWorkouts.filter((w) => w.completedAt).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">{weekLabel}</h2>
          <p className="text-sm text-zinc-400">
            {completedCount} of {workouts.length} completed
          </p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-white">
            {priorityCompleted}/{priorityWorkouts.length}
          </p>
          <p className="text-xs text-zinc-500 uppercase">Priority</p>
        </div>
      </div>

      {/* Priority Workouts */}
      {priorityWorkouts.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-xs font-medium uppercase tracking-wide text-zinc-500">
            Priority Workouts
          </h3>
          <div className="space-y-2">
            {priorityWorkouts.map((workout) => (
              <WorkoutCard key={workout.id} workout={workout} />
            ))}
          </div>
        </div>
      )}

      {/* Cardio */}
      {cardioWorkouts.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-xs font-medium uppercase tracking-wide text-zinc-500">
            Cardio
          </h3>
          <div className="space-y-2">
            {cardioWorkouts.map((workout) => (
              <WorkoutCard key={workout.id} workout={workout} />
            ))}
          </div>
        </div>
      )}

      {/* Active Recovery */}
      {recoveryWorkouts.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-xs font-medium uppercase tracking-wide text-zinc-500">
            Active Recovery (Optional)
          </h3>
          <div className="space-y-2">
            {recoveryWorkouts.map((workout) => (
              <WorkoutCard key={workout.id} workout={workout} />
            ))}
          </div>
        </div>
      )}

      {/* Empty state */}
      {workouts.length === 0 && (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-8 text-center">
          <Dumbbell className="mx-auto h-12 w-12 text-zinc-600" />
          <p className="mt-4 text-zinc-400">No workouts scheduled</p>
          <p className="mt-1 text-sm text-zinc-500">
            Set up your workout preferences to get started
          </p>
        </div>
      )}
    </div>
  );
}
