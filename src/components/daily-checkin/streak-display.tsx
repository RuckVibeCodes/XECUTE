'use client';

import { Streak, STREAK_MILESTONES } from '@/lib/types';
import { Flame, Shield } from 'lucide-react';

interface StreakDisplayProps {
  streak: Streak | null;
}

export function StreakDisplay({ streak }: StreakDisplayProps) {
  if (!streak) return null;

  const currentStreak = streak.current_streak;
  const bestStreak = streak.best_streak;
  const saversAvailable = streak.streak_savers_available;

  // Find the current/next milestone
  const currentMilestone = STREAK_MILESTONES.filter(
    (m) => m.days <= currentStreak
  ).pop();
  const nextMilestone = STREAK_MILESTONES.find((m) => m.days > currentStreak);

  // Calculate progress to next milestone
  const progressToNext = nextMilestone
    ? ((currentStreak - (currentMilestone?.days || 0)) /
        (nextMilestone.days - (currentMilestone?.days || 0))) *
      100
    : 100;

  // Determine fire intensity based on streak length
  const getFireColor = () => {
    if (currentStreak >= 30) return 'text-orange-400';
    if (currentStreak >= 14) return 'text-orange-500';
    if (currentStreak >= 7) return 'text-amber-500';
    return 'text-amber-400';
  };

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
      <div className="flex items-center justify-between">
        {/* Main streak display */}
        <div className="flex items-center gap-3">
          <div className="relative">
            <Flame
              className={`h-8 w-8 ${getFireColor()} ${
                currentStreak > 0 ? 'animate-pulse' : 'text-zinc-600'
              }`}
            />
            {currentStreak >= 7 && (
              <Flame
                className={`absolute -right-1 -top-1 h-4 w-4 ${getFireColor()}`}
              />
            )}
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-white">
                {currentStreak}
              </span>
              <span className="text-sm text-zinc-400">
                day{currentStreak !== 1 ? 's' : ''}
              </span>
            </div>
            {currentMilestone && (
              <p className="text-xs text-zinc-500">
                {currentMilestone.emoji} {currentMilestone.name}
              </p>
            )}
          </div>
        </div>

        {/* Stats */}
        <div className="flex items-center gap-4 text-right">
          {/* Best streak */}
          <div>
            <p className="text-xs text-zinc-500">Best</p>
            <p className="text-sm font-medium text-zinc-300">{bestStreak}</p>
          </div>

          {/* Streak savers */}
          <div className="flex items-center gap-1">
            <Shield
              className={`h-4 w-4 ${
                saversAvailable > 0 ? 'text-sky-400' : 'text-zinc-600'
              }`}
            />
            <span
              className={`text-sm ${
                saversAvailable > 0 ? 'text-sky-400' : 'text-zinc-600'
              }`}
            >
              {saversAvailable}
            </span>
          </div>
        </div>
      </div>

      {/* Progress to next milestone */}
      {nextMilestone && currentStreak > 0 && (
        <div className="mt-3">
          <div className="flex justify-between text-xs text-zinc-500 mb-1">
            <span>{currentStreak} days</span>
            <span>{nextMilestone.days} days</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-zinc-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all duration-500"
              style={{ width: `${Math.min(progressToNext, 100)}%` }}
            />
          </div>
          <p className="mt-1 text-center text-xs text-zinc-500">
            {nextMilestone.days - currentStreak} day
            {nextMilestone.days - currentStreak !== 1 ? 's' : ''} to{' '}
            {nextMilestone.emoji} {nextMilestone.name}
          </p>
        </div>
      )}

      {/* No streak message */}
      {currentStreak === 0 && (
        <p className="mt-2 text-center text-sm text-zinc-500">
          Hit 80% today to start your streak
        </p>
      )}
    </div>
  );
}
