import { redirect } from 'next/navigation';
import { format, startOfWeek } from 'date-fns';
import { toZonedTime } from 'date-fns-tz';
import { AppHeader } from '@/components/layout/app-header';
import { WorkoutQueue } from '@/components/workout/workout-queue';
import { getCurrentUser } from '@/lib/actions/auth';
import { getWeeklyWorkoutQueue, getWorkoutStats } from '@/lib/actions/workouts';
import { Flame, Dumbbell, Clock, History, Trophy } from 'lucide-react';
import Link from 'next/link';

export default async function WorkoutPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect('/sign-in');
  }

  if (!user.onboarding_completed) {
    redirect('/onboarding');
  }

  // Get current week's workouts
  const now = new Date();
  const zonedNow = toZonedTime(now, user.timezone);
  const weekStart = startOfWeek(zonedNow, { weekStartsOn: 1 });
  const weekLabel = `Week of ${format(weekStart, 'MMM d')}`;

  const [workouts, stats] = await Promise.all([
    getWeeklyWorkoutQueue(),
    getWorkoutStats(),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-black pb-20">
      <AppHeader />

      <main className="mx-auto w-full max-w-md flex-1 space-y-6 px-4 py-6">
        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 text-center">
              <div className="flex items-center justify-center gap-1">
                <Dumbbell className="h-4 w-4 text-sky-400" />
                <span className="text-2xl font-bold text-white">
                  {stats.totalWorkouts}
                </span>
              </div>
              <p className="mt-1 text-xs text-zinc-500">Total Workouts</p>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 text-center">
              <div className="flex items-center justify-center gap-1">
                <Flame className="h-4 w-4 text-orange-400" />
                <span className="text-2xl font-bold text-white">
                  {stats.currentStreak}
                </span>
              </div>
              <p className="mt-1 text-xs text-zinc-500">Day Streak</p>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 text-center">
              <div className="flex items-center justify-center gap-1">
                <Clock className="h-4 w-4 text-green-400" />
                <span className="text-2xl font-bold text-white">
                  {stats.avgDuration || '—'}
                </span>
              </div>
              <p className="mt-1 text-xs text-zinc-500">Avg. Duration</p>
            </div>
          </div>
        )}

        {/* Quick Actions */}
        <div className="flex gap-3">
          <Link
            href="/workout/history"
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border border-zinc-800 bg-zinc-900/50 text-zinc-300 hover:bg-zinc-800 transition-colors"
          >
            <History className="h-4 w-4" />
            <span className="text-sm font-medium">History</span>
          </Link>
          <Link
            href="/workout/history/prs"
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border border-zinc-800 bg-zinc-900/50 text-zinc-300 hover:bg-zinc-800 transition-colors"
          >
            <Trophy className="h-4 w-4 text-amber-400" />
            <span className="text-sm font-medium">PRs</span>
          </Link>
        </div>

        {/* Workout Queue */}
        <WorkoutQueue workouts={workouts} weekLabel={weekLabel} />
      </main>
    </div>
  );
}
