'use client';

import { useState, useEffect, ReactNode } from 'react';
import { X, Trophy } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import { getExercisePRHistory, type ExercisePRDataPoint } from '@/lib/actions/workouts';

interface PRChartModalProps {
  exerciseId: string;
  exerciseName: string;
  trigger: ReactNode;
}

export function PRChartModal({ exerciseId, exerciseName, trigger }: PRChartModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [data, setData] = useState<ExercisePRDataPoint[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [viewMode, setViewMode] = useState<'weight' | '1rm'>('weight');

  useEffect(() => {
    if (isOpen && data.length === 0) {
      setIsLoading(true);
      getExercisePRHistory(exerciseId).then((history) => {
        setData(history);
        setIsLoading(false);
      });
    }
  }, [isOpen, exerciseId, data.length]);

  const values = data.map((d) => viewMode === 'weight' ? d.weight : d.estimated1RM);
  const maxValue = Math.max(...values, 1);
  const minValue = Math.min(...values, 0);
  const range = maxValue - minValue || 1;

  // Calculate improvement
  const firstValue = values[0] || 0;
  const lastValue = values[values.length - 1] || 0;
  const improvement = lastValue - firstValue;
  const improvementPercent = firstValue > 0 ? Math.round((improvement / firstValue) * 100) : 0;

  return (
    <>
      <div onClick={() => setIsOpen(true)}>{trigger}</div>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm">
          <div
            className="w-full max-w-lg bg-zinc-900 rounded-t-3xl border-t border-zinc-800 animate-slide-up"
            style={{ maxHeight: '85vh' }}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-zinc-800">
              <div>
                <h2 className="font-semibold text-white">{exerciseName}</h2>
                <p className="text-sm text-zinc-500">Progress over time</p>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full text-zinc-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto" style={{ maxHeight: 'calc(85vh - 80px)' }}>
              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="h-8 w-8 border-2 border-sky-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : data.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-zinc-400">No data available</p>
                </div>
              ) : (
                <>
                  {/* Summary Stats */}
                  <div className="grid grid-cols-3 gap-3 mb-6">
                    <div className="p-3 rounded-xl bg-zinc-800/50 text-center">
                      <p className="text-xs text-zinc-500 mb-1">Current PR</p>
                      <p className="text-xl font-bold text-amber-400">{lastValue}</p>
                      <p className="text-xs text-zinc-500">lbs</p>
                    </div>
                    <div className="p-3 rounded-xl bg-zinc-800/50 text-center">
                      <p className="text-xs text-zinc-500 mb-1">Sessions</p>
                      <p className="text-xl font-bold text-white">{data.length}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-zinc-800/50 text-center">
                      <p className="text-xs text-zinc-500 mb-1">Gain</p>
                      <p className={cn(
                        'text-xl font-bold',
                        improvement > 0 ? 'text-emerald-400' : improvement < 0 ? 'text-red-400' : 'text-zinc-400'
                      )}>
                        {improvement > 0 ? '+' : ''}{improvement}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {improvement > 0 ? '+' : ''}{improvementPercent}%
                      </p>
                    </div>
                  </div>

                  {/* View Mode Toggle */}
                  <div className="flex gap-2 mb-4">
                    <button
                      onClick={() => setViewMode('weight')}
                      className={cn(
                        'flex-1 py-2 rounded-lg text-sm font-medium transition-colors',
                        viewMode === 'weight'
                          ? 'bg-sky-500 text-white'
                          : 'bg-zinc-800 text-zinc-400'
                      )}
                    >
                      Max Weight
                    </button>
                    <button
                      onClick={() => setViewMode('1rm')}
                      className={cn(
                        'flex-1 py-2 rounded-lg text-sm font-medium transition-colors',
                        viewMode === '1rm'
                          ? 'bg-sky-500 text-white'
                          : 'bg-zinc-800 text-zinc-400'
                      )}
                    >
                      Est. 1RM
                    </button>
                  </div>

                  {/* Chart */}
                  <div className="relative h-48 mb-4">
                    {/* Y-axis labels */}
                    <div className="absolute left-0 top-0 bottom-0 w-12 flex flex-col justify-between text-xs text-zinc-500">
                      <span>{maxValue}</span>
                      <span>{Math.round(minValue + range / 2)}</span>
                      <span>{minValue}</span>
                    </div>

                    {/* Chart area */}
                    <div className="absolute left-14 right-0 top-0 bottom-4">
                      <svg className="w-full h-full" preserveAspectRatio="none">
                        {/* Grid lines */}
                        <line x1="0" y1="0" x2="100%" y2="0" stroke="#27272a" strokeWidth="1" />
                        <line x1="0" y1="50%" x2="100%" y2="50%" stroke="#27272a" strokeWidth="1" />
                        <line x1="0" y1="100%" x2="100%" y2="100%" stroke="#27272a" strokeWidth="1" />

                        {/* Line path */}
                        {values.length > 1 && (
                          <polyline
                            fill="none"
                            stroke="#0ea5e9"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            points={values.map((v, i) => {
                              const x = (i / (values.length - 1)) * 100;
                              const y = 100 - ((v - minValue) / range) * 100;
                              return `${x}%,${y}%`;
                            }).join(' ')}
                          />
                        )}

                        {/* Data points */}
                        {values.map((v, i) => {
                          const x = values.length > 1 ? (i / (values.length - 1)) * 100 : 50;
                          const y = 100 - ((v - minValue) / range) * 100;
                          const isMax = v === maxValue;
                          return (
                            <circle
                              key={i}
                              cx={`${x}%`}
                              cy={`${y}%`}
                              r={isMax ? 6 : 4}
                              fill={isMax ? '#fbbf24' : '#0ea5e9'}
                              stroke={isMax ? '#fbbf24' : 'none'}
                              strokeWidth={isMax ? 2 : 0}
                            />
                          );
                        })}
                      </svg>
                    </div>
                  </div>

                  {/* Session List */}
                  <div className="border-t border-zinc-800 pt-4">
                    <h3 className="text-sm font-medium text-zinc-400 mb-3">All Sessions</h3>
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {[...data].reverse().map((point, i) => {
                        const isCurrentPR = point.weight === maxValue;
                        return (
                          <div
                            key={i}
                            className={cn(
                              'flex items-center justify-between p-3 rounded-lg',
                              isCurrentPR ? 'bg-amber-500/10 border border-amber-500/20' : 'bg-zinc-800/50'
                            )}
                          >
                            <div className="flex items-center gap-3">
                              {isCurrentPR && <Trophy className="h-4 w-4 text-amber-400" />}
                              <div>
                                <p className="text-sm text-white">
                                  {point.weight} lbs × {point.reps} reps
                                </p>
                                <p className="text-xs text-zinc-500">
                                  {format(parseISO(point.date), 'MMM d, yyyy')}
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-sm text-zinc-400">
                                Est. 1RM: {point.estimated1RM}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
