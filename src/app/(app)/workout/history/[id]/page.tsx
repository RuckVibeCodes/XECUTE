import { redirect, notFound } from 'next/navigation';
import Link from 'next/link';
import { format, parseISO } from 'date-fns';
import { ChevronLeft, Clock, Dumbbell, Flame, Trophy, Battery } from 'lucide-react';
import { getCurrentUser } from '@/lib/actions/auth';
import { getWorkoutHistoryById } from '@/lib/actions/workouts';

const ENERGY_EMOJI: Record<number, string> = {
  1: '😵',
  2: '😓',
  3: '💪',
  4: '🔥',
  5: '⚡',
};

export default async function WorkoutDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const user = await getCurrentUser();

  if (!user) {
    redirect('/sign-in');
  }

  const workout = await getWorkoutHistoryById(params.id);

  if (!workout) {
    notFound();
  }

  return (
    <div className="flex min-h-screen flex-col bg-black pb-20">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-zinc-800 bg-black/80 backdrop-blur-lg">
        <div className="flex items-center justify-between px-4 py-3">
          <Link
            href="/workout/history"
            className="flex items-center gap-1 text-zinc-400 hover:text-white"
          >
            <ChevronLeft className="h-5 w-5" />
            <span>History</span>
          </Link>
          <h1 className="text-lg font-semibold text-white">Workout Details</h1>
          <div className="w-16" />
        </div>
      </header>

      <main className="mx-auto w-full max-w-md flex-1 px-4 py-6 space-y-6">
        {/* Workout Header */}
        <div className="text-center">
          <h2 className="text-xl font-bold text-white mb-1">{workout.workoutName}</h2>
          <p className="text-zinc-400">
            {format(parseISO(workout.workoutDate), 'EEEE, MMMM d, yyyy')}
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
            <div className="flex items-center gap-2 mb-1">
              <Clock className="h-4 w-4 text-sky-400" />
              <span className="text-xs text-zinc-500 uppercase">Duration</span>
            </div>
            <p className="text-2xl font-bold text-white">
              {workout.durationMinutes || '—'} <span className="text-base font-normal text-zinc-500">min</span>
            </p>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
            <div className="flex items-center gap-2 mb-1">
              <Dumbbell className="h-4 w-4 text-amber-400" />
              <span className="text-xs text-zinc-500 uppercase">Exercises</span>
            </div>
            <p className="text-2xl font-bold text-white">{workout.exercises.length}</p>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
            <div className="flex items-center gap-2 mb-1">
              <Flame className="h-4 w-4 text-red-400" />
              <span className="text-xs text-zinc-500 uppercase">Volume</span>
            </div>
            <p className="text-2xl font-bold text-white">
              {workout.totalVolume >= 1000
                ? `${(workout.totalVolume / 1000).toFixed(1)}k`
                : workout.totalVolume}
              <span className="text-base font-normal text-zinc-500 ml-1">lbs</span>
            </p>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
            <div className="flex items-center gap-2 mb-1">
              <Battery className="h-4 w-4 text-green-400" />
              <span className="text-xs text-zinc-500 uppercase">Energy</span>
            </div>
            <p className="text-2xl font-bold text-white">
              {workout.energyLevel ? ENERGY_EMOJI[workout.energyLevel] : '—'}
            </p>
          </div>
        </div>

        {/* PRs Hit */}
        {workout.prsHit > 0 && (
          <div className="flex items-center justify-center gap-2 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
            <Trophy className="h-5 w-5 text-amber-400" />
            <span className="text-amber-400 font-medium">
              {workout.prsHit} PR{workout.prsHit > 1 ? 's' : ''} hit this session!
            </span>
          </div>
        )}

        {/* Exercises */}
        <div>
          <h3 className="text-sm font-medium text-zinc-400 mb-3">Exercises</h3>
          <div className="space-y-3">
            {workout.exercises.map((exercise, i) => (
              <div
                key={i}
                className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4"
              >
                <h4 className="font-medium text-white mb-3">{exercise.exerciseName}</h4>
                <div className="space-y-2">
                  {exercise.sets.map((set, j) => (
                    <div
                      key={j}
                      className="flex items-center justify-between text-sm"
                    >
                      <span className="text-zinc-500">Set {j + 1}</span>
                      <div className="flex items-center gap-3">
                        {set.weight && (
                          <span className="text-white">{set.weight} lbs</span>
                        )}
                        <span className="text-zinc-400">× {set.reps} reps</span>
                        {set.isPR && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 text-xs">
                            PR
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                {exercise.notes && (
                  <p className="mt-3 text-sm text-zinc-500 italic">
                    {exercise.notes}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Notes */}
        {workout.notes && (
          <div>
            <h3 className="text-sm font-medium text-zinc-400 mb-3">Notes</h3>
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
              <p className="text-zinc-300 text-sm">{workout.notes}</p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
