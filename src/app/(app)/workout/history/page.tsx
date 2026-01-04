import { redirect } from 'next/navigation';
import Link from 'next/link';
import { ChevronLeft, Dumbbell, Clock, Flame, Trophy, ChevronRight } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { getCurrentUser } from '@/lib/actions/auth';
import { getWorkoutHistory, getWorkoutStats, getAllExercisePRs } from '@/lib/actions/workouts';
import { cn } from '@/lib/utils';

// Energy level emoji mapping
const ENERGY_EMOJI: Record<number, string> = {
  1: '😵',
  2: '😓',
  3: '💪',
  4: '🔥',
  5: '⚡',
};

export default async function WorkoutHistoryPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/sign-in');

  const [workouts, stats, prs] = await Promise.all([
    getWorkoutHistory(50),
    getWorkoutStats(),
    getAllExercisePRs(),
  ]);

  // Group workouts by month
  const workoutsByMonth = workouts.reduce((acc, workout) => {
    const monthKey = format(parseISO(workout.workoutDate), 'MMMM yyyy');
    if (!acc[monthKey]) acc[monthKey] = [];
    acc[monthKey].push(workout);
    return acc;
  }, {} as Record<string, typeof workouts>);

  return (
    <div className="min-h-screen bg-black pb-24">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-black/90 backdrop-blur-lg border-b border-zinc-800">
        <div className="flex items-center justify-between px-4 py-4">
          <Link
            href="/workout"
            className="flex h-10 w-10 items-center justify-center rounded-full text-zinc-400 hover:text-white"
          >
            <ChevronLeft className="h-6 w-6" />
          </Link>
          <h1 className="text-lg font-semibold text-white">Workout History</h1>
          <div className="w-10" />
        </div>
      </div>

      <div className="px-4 py-6 space-y-6">
        {/* Stats Summary */}
        {stats && (
          <div className="grid grid-cols-2 gap-3">
            <div className="p-4 rounded-2xl bg-zinc-900/80 border border-zinc-800">
              <div className="flex items-center gap-2 mb-1">
                <Dumbbell className="h-4 w-4 text-sky-400" />
                <span className="text-xs text-zinc-500 uppercase">Total</span>
              </div>
              <p className="text-2xl font-bold text-white">{stats.totalWorkouts}</p>
              <p className="text-xs text-zinc-500">workouts</p>
            </div>
            <div className="p-4 rounded-2xl bg-zinc-900/80 border border-zinc-800">
              <div className="flex items-center gap-2 mb-1">
                <Clock className="h-4 w-4 text-amber-400" />
                <span className="text-xs text-zinc-500 uppercase">Avg</span>
              </div>
              <p className="text-2xl font-bold text-white">{stats.avgDuration}</p>
              <p className="text-xs text-zinc-500">min/workout</p>
            </div>
          </div>
        )}

        {/* PR Records Link */}
        {prs.length > 0 && (
          <Link
            href="/workout/history/prs"
            className="flex items-center justify-between p-4 rounded-2xl bg-gradient-to-r from-amber-500/10 to-amber-600/5 border border-amber-500/20"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-500/20">
                <Trophy className="h-5 w-5 text-amber-400" />
              </div>
              <div>
                <p className="font-medium text-white">Personal Records</p>
                <p className="text-sm text-zinc-400">{prs.length} exercises tracked</p>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 text-zinc-500" />
          </Link>
        )}

        {/* Workout History by Month */}
        {Object.entries(workoutsByMonth).length === 0 ? (
          <div className="text-center py-12">
            <Dumbbell className="h-12 w-12 text-zinc-700 mx-auto mb-4" />
            <p className="text-zinc-400">No workouts yet</p>
            <p className="text-sm text-zinc-600 mt-1">Complete your first workout to see it here</p>
          </div>
        ) : (
          Object.entries(workoutsByMonth).map(([month, monthWorkouts]) => (
            <div key={month}>
              <h2 className="text-sm font-medium text-zinc-500 uppercase tracking-wide mb-3">
                {month}
              </h2>
              <div className="space-y-2">
                {monthWorkouts.map((workout) => (
                  <Link
                    key={workout.id}
                    href={`/workout/history/${workout.id}`}
                    className="block p-4 rounded-xl bg-zinc-900/60 border border-zinc-800 hover:border-zinc-700 transition-colors"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <p className="font-medium text-white">{workout.workoutName}</p>
                        <p className="text-sm text-zinc-500">
                          {format(parseISO(workout.workoutDate), 'EEEE, MMM d')}
                        </p>
                      </div>
                      {workout.energyLevel && (
                        <span className="text-xl">{ENERGY_EMOJI[workout.energyLevel]}</span>
                      )}
                    </div>

                    <div className="flex items-center gap-4 text-sm">
                      {workout.durationMinutes && (
                        <div className="flex items-center gap-1 text-zinc-400">
                          <Clock className="h-3.5 w-3.5" />
                          <span>{workout.durationMinutes} min</span>
                        </div>
                      )}
                      {workout.totalSets > 0 && (
                        <div className="flex items-center gap-1 text-zinc-400">
                          <Dumbbell className="h-3.5 w-3.5" />
                          <span>{workout.totalSets} sets</span>
                        </div>
                      )}
                      {workout.totalVolume > 0 && (
                        <div className="flex items-center gap-1 text-zinc-400">
                          <Flame className="h-3.5 w-3.5" />
                          <span>{workout.totalVolume.toLocaleString()} lbs</span>
                        </div>
                      )}
                    </div>

                    {/* Completion type badge */}
                    <div className="mt-2">
                      <span className={cn(
                        'text-xs px-2 py-0.5 rounded-full',
                        workout.completionType === 'full'
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : workout.completionType === 'partial'
                            ? 'bg-amber-500/20 text-amber-400'
                            : 'bg-zinc-700 text-zinc-400'
                      )}>
                        {workout.completionType === 'full' ? 'Completed' :
                         workout.completionType === 'partial' ? 'Partial' : 'Quick Log'}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
