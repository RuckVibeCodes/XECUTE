'use client';

import { useState } from 'react';
import { PhotoSessionWithPhotos } from '@/lib/types';
import { PhotoSessionWithCycle, ProgramCycleInfo } from '@/lib/actions/photos';
import { PhotoComparison } from './photo-comparison';
import { CrossCycleComparison } from './cross-cycle-comparison';
import { Layers, ArrowLeftRight } from 'lucide-react';

interface ProofModeToggleProps {
  currentCycleSessions: PhotoSessionWithPhotos[];
  allCycleSessions: PhotoSessionWithCycle[];
  cycles: ProgramCycleInfo[];
  hasMultipleCycles: boolean;
}

export function ProofModeToggle({
  currentCycleSessions,
  allCycleSessions,
  cycles,
  hasMultipleCycles,
}: ProofModeToggleProps) {
  const [mode, setMode] = useState<'current' | 'cross-cycle'>('current');

  // If only one cycle, just show regular comparison
  if (!hasMultipleCycles) {
    return <PhotoComparison sessions={currentCycleSessions} />;
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium uppercase tracking-wide text-zinc-500">
          Before & After
        </h3>

        {/* Mode Toggle */}
        <div className="flex rounded-lg border border-zinc-700 bg-zinc-900/50 p-0.5">
          <button
            onClick={() => setMode('current')}
            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              mode === 'current'
                ? 'bg-zinc-800 text-white'
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <ArrowLeftRight className="h-3 w-3" />
            This Cycle
          </button>
          <button
            onClick={() => setMode('cross-cycle')}
            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              mode === 'cross-cycle'
                ? 'bg-zinc-800 text-white'
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <Layers className="h-3 w-3" />
            All Cycles
          </button>
        </div>
      </div>

      {mode === 'current' ? (
        <PhotoComparison sessions={currentCycleSessions} showHeader={false} />
      ) : (
        <CrossCycleComparison
          sessions={allCycleSessions}
          cycles={cycles}
        />
      )}
    </div>
  );
}
