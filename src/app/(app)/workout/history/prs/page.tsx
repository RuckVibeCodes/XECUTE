import { redirect } from 'next/navigation';
import Link from 'next/link';
import { ChevronLeft, Trophy, TrendingUp, Calendar } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { getCurrentUser } from '@/lib/actions/auth';
import { getAllExercisePRs } from '@/lib/actions/workouts';
import { PRChartModal } from '@/components/workout/pr-chart-modal';

export default async function PRsPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/sign-in');

  const prs = await getAllExercisePRs();

  return (
    <div className="min-h-screen bg-black pb-24">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-black/90 backdrop-blur-lg border-b border-zinc-800">
        <div className="flex items-center justify-between px-4 py-4">
          <Link
            href="/workout/history"
            className="flex h-10 w-10 items-center justify-center rounded-full text-zinc-400 hover:text-white"
          >
            <ChevronLeft className="h-6 w-6" />
          </Link>
          <h1 className="text-lg font-semibold text-white">Personal Records</h1>
          <div className="w-10" />
        </div>
      </div>

      <div className="px-4 py-6">
        {/* Summary */}
        <div className="flex items-center gap-3 mb-6 p-4 rounded-2xl bg-gradient-to-r from-amber-500/10 to-amber-600/5 border border-amber-500/20">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/20">
            <Trophy className="h-6 w-6 text-amber-400" />
          </div>
          <div>
            <p className="text-2xl font-bold text-white">{prs.length}</p>
            <p className="text-sm text-zinc-400">Exercises with PRs</p>
          </div>
        </div>

        {/* PR List */}
        {prs.length === 0 ? (
          <div className="text-center py-12">
            <Trophy className="h-12 w-12 text-zinc-700 mx-auto mb-4" />
            <p className="text-zinc-400">No PRs recorded yet</p>
            <p className="text-sm text-zinc-600 mt-1">Log your workouts to track your progress</p>
          </div>
        ) : (
          <div className="space-y-3">
            {prs.map((pr, index) => (
              <PRChartModal
                key={pr.exerciseId}
                exerciseId={pr.exerciseId}
                exerciseName={pr.exerciseName}
                trigger={
                  <button className="w-full p-4 rounded-xl bg-zinc-900/60 border border-zinc-800 hover:border-zinc-700 transition-colors text-left">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          {index < 3 && (
                            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-500/20 text-amber-400 text-xs font-bold">
                              {index + 1}
                            </span>
                          )}
                          <p className="font-medium text-white">{pr.exerciseName}</p>
                        </div>
                        <div className="flex items-center gap-3 text-sm text-zinc-500">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" />
                            {format(parseISO(pr.prDate), 'MMM d, yyyy')}
                          </span>
                          <span>{pr.totalSessions} sessions</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xl font-bold text-amber-400">{pr.currentPR}</p>
                        <p className="text-xs text-zinc-500">lbs</p>
                      </div>
                    </div>
                    <div className="mt-2 flex items-center gap-1 text-xs text-sky-400">
                      <TrendingUp className="h-3 w-3" />
                      <span>Tap to see progress chart</span>
                    </div>
                  </button>
                }
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
