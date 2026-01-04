'use client';

import { cn } from '@/lib/utils';
import type { NutritionProgress } from '@/lib/types';

interface MacroProgressProps {
  progress: NutritionProgress;
}

export function MacroProgress({ progress }: MacroProgressProps) {
  const macros = [
    {
      label: 'Calories',
      current: progress.calories.current,
      target: progress.calories.target,
      percentage: progress.calories.percentage,
      unit: 'kcal',
      color: 'bg-orange-500',
      bgColor: 'bg-orange-500/20',
    },
    {
      label: 'Protein',
      current: progress.protein.current,
      target: progress.protein.target,
      percentage: progress.protein.percentage,
      unit: 'g',
      color: 'bg-sky-500',
      bgColor: 'bg-sky-500/20',
    },
    {
      label: 'Carbs',
      current: progress.carbs.current,
      target: progress.carbs.target,
      percentage: progress.carbs.percentage,
      unit: 'g',
      color: 'bg-green-500',
      bgColor: 'bg-green-500/20',
    },
    {
      label: 'Fat',
      current: progress.fat.current,
      target: progress.fat.target,
      percentage: progress.fat.percentage,
      unit: 'g',
      color: 'bg-purple-500',
      bgColor: 'bg-purple-500/20',
    },
  ];

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
      {/* Main Calorie Ring */}
      <div className="mb-4 flex items-center justify-center">
        <div className="relative h-28 w-28">
          {/* Background circle */}
          <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100">
            <circle
              cx="50"
              cy="50"
              r="42"
              fill="none"
              stroke="currentColor"
              strokeWidth="8"
              className="text-zinc-800"
            />
            <circle
              cx="50"
              cy="50"
              r="42"
              fill="none"
              stroke="currentColor"
              strokeWidth="8"
              strokeDasharray={`${2 * Math.PI * 42}`}
              strokeDashoffset={`${2 * Math.PI * 42 * (1 - Math.min(progress.calories.percentage, 100) / 100)}`}
              strokeLinecap="round"
              className="text-orange-500 transition-all duration-500"
            />
          </svg>
          {/* Center text */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-bold text-white">
              {progress.calories.current}
            </span>
            <span className="text-xs text-zinc-500">
              / {progress.calories.target}
            </span>
          </div>
        </div>
      </div>

      {/* Macro Bars */}
      <div className="space-y-3">
        {macros.slice(1).map((macro) => (
          <div key={macro.label} className="space-y-1">
            <div className="flex items-center justify-between text-sm">
              <span className="text-zinc-400">{macro.label}</span>
              <span className="text-white">
                {macro.current}
                <span className="text-zinc-500">
                  {' '}
                  / {macro.target}
                  {macro.unit}
                </span>
              </span>
            </div>
            <div className={cn('h-2 overflow-hidden rounded-full', macro.bgColor)}>
              <div
                className={cn('h-full rounded-full transition-all duration-500', macro.color)}
                style={{ width: `${Math.min(macro.percentage, 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Remaining macros indicator */}
      {progress.calories.current < progress.calories.target && (
        <div className="mt-4 rounded-lg bg-zinc-800/50 p-3">
          <p className="text-center text-sm text-zinc-400">
            <span className="font-medium text-white">
              {progress.calories.target - progress.calories.current}
            </span>{' '}
            calories remaining
          </p>
          <div className="mt-1 flex items-center justify-center gap-4 text-xs text-zinc-500">
            <span>
              {progress.protein.target - progress.protein.current}g protein
            </span>
            <span>
              {progress.carbs.target - progress.carbs.current}g carbs
            </span>
            <span>
              {progress.fat.target - progress.fat.current}g fat
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
