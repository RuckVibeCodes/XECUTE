'use client';

import { useState, useEffect, useCallback } from 'react';
import { Droplets, Plus, Minus, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { updateWaterIntake } from '@/lib/actions/checkins';

interface WaterTrackerProps {
  checkinId: string;
  initialOunces?: number;
  goalOunces?: number;
  disabled?: boolean;
}

// Pre-defined quick-add buttons
const QUICK_ADD = [8, 12, 16, 24]; // Common cup/bottle sizes

export function WaterTracker({
  checkinId,
  initialOunces = 0,
  goalOunces = 64, // 8 cups = 64 oz is common recommendation
  disabled = false,
}: WaterTrackerProps) {
  const [ounces, setOunces] = useState(initialOunces);
  const [showSuccess, setShowSuccess] = useState(false);

  const progress = Math.min((ounces / goalOunces) * 100, 100);
  const reachedGoal = ounces >= goalOunces;

  // Debounced save to database
  const saveWater = useCallback(async (newOunces: number) => {
    try {
      await updateWaterIntake(checkinId, newOunces);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 1500);
    } catch (error) {
      console.error('Failed to save water intake:', error);
    }
  }, [checkinId]);

  // Debounce saves
  useEffect(() => {
    if (ounces === initialOunces) return;

    const timeout = setTimeout(() => {
      saveWater(ounces);
    }, 500);

    return () => clearTimeout(timeout);
  }, [ounces, initialOunces, saveWater]);

  const handleAdd = (amount: number) => {
    if (disabled) return;
    setOunces((prev) => prev + amount);
  };

  const handleSubtract = () => {
    if (disabled) return;
    setOunces((prev) => Math.max(0, prev - 8));
  };

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className={cn(
            'flex h-8 w-8 items-center justify-center rounded-full',
            reachedGoal ? 'bg-sky-500' : 'bg-zinc-800'
          )}>
            <Droplets className={cn('h-4 w-4', reachedGoal ? 'text-white' : 'text-sky-400')} />
          </div>
          <div>
            <h3 className="font-medium text-white">Water</h3>
            <p className="text-xs text-zinc-500">Daily hydration</p>
          </div>
        </div>

        <div className="text-right">
          <div className="flex items-center gap-1">
            <span className={cn(
              'text-xl font-bold tabular-nums',
              reachedGoal ? 'text-sky-400' : 'text-white'
            )}>
              {ounces}
            </span>
            <span className="text-sm text-zinc-500">/ {goalOunces} oz</span>
          </div>
          {showSuccess && (
            <span className="text-xs text-emerald-400 flex items-center gap-1 justify-end">
              <Check className="h-3 w-3" />
              Saved
            </span>
          )}
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-2 rounded-full bg-zinc-800 overflow-hidden mb-4">
        <div
          className={cn(
            'h-full transition-all duration-500 ease-out animate-progress-fill',
            reachedGoal ? 'bg-sky-400' : 'bg-sky-500/70'
          )}
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Quick add buttons */}
      <div className="flex items-center gap-2">
        {/* Subtract button */}
        <button
          onClick={handleSubtract}
          disabled={disabled || ounces === 0}
          className={cn(
            'flex h-10 w-10 items-center justify-center rounded-xl border transition-colors',
            disabled || ounces === 0
              ? 'border-zinc-800 text-zinc-600 cursor-not-allowed'
              : 'border-zinc-700 text-zinc-400 hover:border-zinc-600 hover:text-white active:scale-95'
          )}
        >
          <Minus className="h-4 w-4" />
        </button>

        {/* Quick add options */}
        <div className="flex-1 grid grid-cols-4 gap-2">
          {QUICK_ADD.map((amount) => (
            <button
              key={amount}
              onClick={() => handleAdd(amount)}
              disabled={disabled}
              className={cn(
                'flex flex-col items-center justify-center py-2 rounded-xl border transition-all',
                disabled
                  ? 'border-zinc-800 text-zinc-600 cursor-not-allowed'
                  : 'border-zinc-700 bg-zinc-800/50 text-zinc-300 hover:border-sky-500/50 hover:bg-sky-500/10 active:scale-95'
              )}
            >
              <Plus className="h-3 w-3 mb-0.5" />
              <span className="text-xs font-medium">{amount}oz</span>
            </button>
          ))}
        </div>
      </div>

      {/* Goal achievement message */}
      {reachedGoal && (
        <div className="mt-3 flex items-center justify-center gap-2 text-sky-400 text-sm">
          <Check className="h-4 w-4" />
          <span>Hydration goal reached!</span>
        </div>
      )}
    </div>
  );
}
