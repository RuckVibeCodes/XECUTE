'use client';

import { useState } from 'react';
import { ProgressStats } from '@/lib/types';
import { MeasurementInput } from './measurement-input';
import { TrendingDown, TrendingUp, Minus, Plus, Scale, Ruler } from 'lucide-react';

interface ProgressStatsCardProps {
  stats: ProgressStats | null;
  currentWeight?: number | null;
}

// Simple sparkline component
function Sparkline({
  data,
  color = 'sky',
  width = 80,
  height = 24,
}: {
  data: number[];
  color?: 'sky' | 'amber';
  width?: number;
  height?: number;
}) {
  if (data.length < 2) return null;

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;

  const points = data.map((value, index) => {
    const x = (index / (data.length - 1)) * width;
    const y = height - ((value - min) / range) * height;
    return `${x},${y}`;
  });

  const colorClass = color === 'sky' ? 'stroke-sky-400' : 'stroke-amber-400';

  return (
    <svg width={width} height={height} className="overflow-visible">
      <polyline
        points={points.join(' ')}
        fill="none"
        className={colorClass}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function formatChange(change: number | null, unit: string): string {
  if (change === null) return '—';
  const sign = change > 0 ? '+' : '';
  return `${sign}${change.toFixed(1)}${unit}`;
}

function TrendIcon({ change }: { change: number | null }) {
  if (change === null) return <Minus className="h-4 w-4 text-zinc-500" />;
  if (change < 0) return <TrendingDown className="h-4 w-4 text-green-400" />;
  if (change > 0) return <TrendingUp className="h-4 w-4 text-amber-400" />;
  return <Minus className="h-4 w-4 text-zinc-500" />;
}

export function ProgressStatsCard({ stats, currentWeight }: ProgressStatsCardProps) {
  const [inputOpen, setInputOpen] = useState(false);

  const hasData = stats && (stats.currentWeight !== null || stats.currentWaist !== null);

  return (
    <>
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium uppercase tracking-wide text-zinc-500">
            Progress Stats
          </h3>
          <button
            onClick={() => setInputOpen(true)}
            className="flex items-center gap-1 rounded-lg bg-sky-500/10 px-3 py-1.5 text-xs font-medium text-sky-400 hover:bg-sky-500/20 transition-colors tap-scale"
          >
            <Plus className="h-3 w-3" />
            Log Progress
          </button>
        </div>

        {hasData ? (
          <div className="rounded-lg border border-zinc-800 bg-zinc-900/30 p-4">
            <div className="grid grid-cols-2 gap-4">
              {/* Weight Section */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-zinc-400">
                  <Scale className="h-4 w-4" />
                  <span>Weight</span>
                </div>
                {stats.currentWeight !== null ? (
                  <>
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-bold text-white">
                        {stats.currentWeight}
                      </span>
                      <span className="text-sm text-zinc-500">lbs</span>
                    </div>
                    {stats.weightChange !== null && (
                      <div className="flex items-center gap-1">
                        <TrendIcon change={stats.weightChange} />
                        <span
                          className={`text-sm font-medium ${
                            stats.weightChange < 0
                              ? 'text-green-400'
                              : stats.weightChange > 0
                              ? 'text-amber-400'
                              : 'text-zinc-400'
                          }`}
                        >
                          {formatChange(stats.weightChange, ' lbs')}
                        </span>
                      </div>
                    )}
                    {stats.recentWeights.length >= 2 && (
                      <Sparkline
                        data={stats.recentWeights.map((w) => w.weight)}
                        color="sky"
                      />
                    )}
                  </>
                ) : (
                  <p className="text-sm text-zinc-500">No data yet</p>
                )}
              </div>

              {/* Waist Section */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-zinc-400">
                  <Ruler className="h-4 w-4" />
                  <span>Waist</span>
                </div>
                {stats.currentWaist !== null ? (
                  <>
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-bold text-white">
                        {stats.currentWaist}
                      </span>
                      <span className="text-sm text-zinc-500">in</span>
                    </div>
                    {stats.waistChange !== null && (
                      <div className="flex items-center gap-1">
                        <TrendIcon change={stats.waistChange} />
                        <span
                          className={`text-sm font-medium ${
                            stats.waistChange < 0
                              ? 'text-green-400'
                              : stats.waistChange > 0
                              ? 'text-amber-400'
                              : 'text-zinc-400'
                          }`}
                        >
                          {formatChange(stats.waistChange, '"')}
                        </span>
                      </div>
                    )}
                    {stats.recentWaists.length >= 2 && (
                      <Sparkline
                        data={stats.recentWaists.map((w) => w.waist)}
                        color="amber"
                      />
                    )}
                  </>
                ) : (
                  <p className="text-sm text-zinc-500">No data yet</p>
                )}
              </div>
            </div>

            {/* Weekly Change Summary */}
            {stats.weeklyWeightChange !== null && (
              <div className="mt-4 pt-3 border-t border-zinc-800">
                <p className="text-xs text-zinc-500">
                  This week:{' '}
                  <span
                    className={
                      stats.weeklyWeightChange < 0
                        ? 'text-green-400'
                        : stats.weeklyWeightChange > 0
                        ? 'text-amber-400'
                        : 'text-zinc-400'
                    }
                  >
                    {formatChange(stats.weeklyWeightChange, ' lbs')}
                  </span>
                </p>
              </div>
            )}
          </div>
        ) : (
          <button
            onClick={() => setInputOpen(true)}
            className="w-full rounded-lg border border-dashed border-zinc-700 bg-zinc-900/30 p-6 text-center card-interactive"
          >
            <div className="flex justify-center gap-4 mb-3">
              <Scale className="h-6 w-6 text-zinc-500" />
              <Ruler className="h-6 w-6 text-zinc-500" />
            </div>
            <p className="text-sm font-medium text-zinc-300">Log Your Progress</p>
            <p className="text-xs text-zinc-500 mt-1">
              Track weight and waist measurements weekly
            </p>
          </button>
        )}
      </div>

      <MeasurementInput
        open={inputOpen}
        onOpenChange={setInputOpen}
        initialWeight={currentWeight ?? stats?.currentWeight}
        initialWaist={stats?.currentWaist}
      />
    </>
  );
}
