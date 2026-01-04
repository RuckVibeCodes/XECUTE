'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Trophy, TrendingUp, Dumbbell, Target, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { restartProgram } from '@/lib/actions/programs';
import { ProgramStats } from '@/lib/types';

interface ProgramCompleteProps {
  programId: string;
  programName: string;
  cycleNumber: number;
  stats: ProgramStats;
}

export function ProgramComplete({
  programId,
  programName,
  cycleNumber,
  stats,
}: ProgramCompleteProps) {
  const router = useRouter();
  const [isRestarting, setIsRestarting] = useState(false);

  async function handleRestart() {
    setIsRestarting(true);
    try {
      const newProgram = await restartProgram(programId);
      if (newProgram) {
        router.push('/today');
        router.refresh();
      }
    } catch (error) {
      console.error('Error restarting program:', error);
    } finally {
      setIsRestarting(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-sky-600">
          <Trophy className="h-8 w-8 text-white" />
        </div>
        <h1 className="text-2xl font-bold text-white">Program Complete</h1>
        <p className="mt-1 text-zinc-400">
          {programName} - Cycle {cycleNumber}
        </p>
      </div>

      {/* Stats */}
      <div className="space-y-3">
        <h2 className="text-sm font-medium uppercase tracking-wide text-zinc-500">
          Your Results
        </h2>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
            <div className="flex items-center gap-2 text-zinc-400">
              <TrendingUp className="h-4 w-4" />
              <span className="text-xs uppercase tracking-wide">Avg Score</span>
            </div>
            <p className="mt-2 text-3xl font-bold text-white">{stats.avgScore}%</p>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
            <div className="flex items-center gap-2 text-zinc-400">
              <Dumbbell className="h-4 w-4" />
              <span className="text-xs uppercase tracking-wide">Workouts</span>
            </div>
            <p className="mt-2 text-3xl font-bold text-white">{stats.workoutsCompleted}</p>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
            <div className="flex items-center gap-2 text-zinc-400">
              <Target className="h-4 w-4" />
              <span className="text-xs uppercase tracking-wide">Protein Days</span>
            </div>
            <p className="mt-2 text-3xl font-bold text-white">{stats.proteinHitDays}</p>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
            <div className="flex items-center gap-2 text-zinc-400">
              <TrendingUp className="h-4 w-4" />
              <span className="text-xs uppercase tracking-wide">Days Logged</span>
            </div>
            <p className="mt-2 text-3xl font-bold text-white">{stats.totalDays}</p>
          </div>
        </div>
      </div>

      {/* Next Steps */}
      <div className="space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
        <div>
          <h3 className="font-medium text-white">What&apos;s Next?</h3>
          <p className="mt-1 text-sm text-zinc-400">
            Ready for another round? Your macros will be recalculated based on your current weight
            to keep you progressing.
          </p>
        </div>

        <Button
          onClick={handleRestart}
          disabled={isRestarting}
          className="w-full bg-sky-500 text-white hover:bg-sky-600"
        >
          {isRestarting ? (
            'Starting New Cycle...'
          ) : (
            <>
              <RotateCcw className="mr-2 h-4 w-4" />
              Run Program Again
            </>
          )}
        </Button>
      </div>

      {/* Note about photos */}
      <p className="text-center text-sm text-zinc-500">
        Check the Proof tab to compare your transformation photos from this cycle.
      </p>
    </div>
  );
}
