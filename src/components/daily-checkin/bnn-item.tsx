'use client';

import { useState } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import { updateCheckinItem } from '@/lib/actions/checkins';
import { useToast } from '@/components/ui/toast-provider';
import { LateWarningModal } from './late-warning-modal';

interface BnnItemProps {
  id: string;
  name: string;
  points: number;
  completed: boolean;
  wasLate: boolean;
  mustCompleteBefore: string | null;
  lateWarning?: string;
  subtitle?: string;
  disabled?: boolean;
  progress?: {
    current: number;
    target: number;
    unit: string;
  };
}

// Toast messages for different BNNs
const TOAST_MESSAGES: Record<string, string> = {
  'Workout Completed': 'Workout logged',
  'Protein Target Hit': 'Protein target hit',
  'Steps/Cardio': 'Steps completed',
  'Sleep ≥ 7h': 'Sleep logged',
  'Hydration Target Hit': 'Hydration logged',
};

export function BnnItem({
  id,
  name,
  points,
  completed,
  wasLate,
  mustCompleteBefore,
  lateWarning,
  subtitle,
  disabled = false,
  progress,
}: BnnItemProps) {
  const [isChecked, setIsChecked] = useState(completed);
  const [showLateWarning, setShowLateWarning] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [justCompleted, setJustCompleted] = useState(false);
  const { showToast } = useToast();

  async function handleToggle() {
    if (disabled || isUpdating) return;

    const newValue = !isChecked;
    setIsUpdating(true);

    try {
      // If checking (not unchecking), check if it would be late
      if (newValue) {
        const result = await updateCheckinItem(id, true, false);

        if (result.wasLate && !result.success) {
          // Show late warning modal
          setShowLateWarning(true);
          setIsUpdating(false);
          return;
        }

        // Show completion animation and toast
        setJustCompleted(true);
        showToast(TOAST_MESSAGES[name] || 'Saved');
        setTimeout(() => setJustCompleted(false), 300);
      } else {
        // Unchecking - just do it
        await updateCheckinItem(id, false, true);
      }

      setIsChecked(newValue);
    } catch (error) {
      console.error('Error updating item:', error);
    } finally {
      setIsUpdating(false);
    }
  }

  async function handleConfirmLate() {
    setIsUpdating(true);
    setShowLateWarning(false);

    try {
      const result = await updateCheckinItem(id, true, true);
      if (result.success) {
        setIsChecked(true);
        setJustCompleted(true);
        showToast(TOAST_MESSAGES[name] || 'Saved');
        setTimeout(() => setJustCompleted(false), 300);
      }
    } catch (error) {
      console.error('Error confirming late:', error);
    } finally {
      setIsUpdating(false);
    }
  }

  return (
    <>
      <div
        className={cn(
          'tap-scale flex items-center justify-between rounded-lg border px-4 py-3 transition-all duration-150',
          isChecked
            ? 'border-zinc-700 bg-zinc-800/50'
            : 'border-zinc-800 bg-zinc-900/30',
          disabled ? 'opacity-50' : 'cursor-pointer card-interactive',
          justCompleted && 'glow-accent scale-[1.02]'
        )}
        onClick={handleToggle}
      >
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <Checkbox
            checked={isChecked}
            disabled={disabled || isUpdating}
            className={cn(
              'h-5 w-5 rounded-full border-2 transition-all duration-150 shrink-0',
              isChecked ? 'border-sky-500 bg-sky-500 scale-110' : 'border-zinc-600'
            )}
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  'text-sm font-medium',
                  isChecked ? 'text-zinc-300' : 'text-white'
                )}
              >
                {name}
              </span>
              {subtitle && !progress && (
                <span className="text-xs text-zinc-500">({subtitle})</span>
              )}
              {wasLate && isChecked && (
                <span className="text-xs text-yellow-500">(late)</span>
              )}
            </div>
            {/* Progress bar for tracked items like protein */}
            {progress && (
              <div className="mt-1.5 flex items-center gap-2">
                <div className="flex-1 h-1.5 bg-zinc-700 rounded-full overflow-hidden">
                  <div
                    className={cn(
                      'h-full rounded-full transition-all duration-300',
                      progress.current >= progress.target
                        ? 'bg-green-500'
                        : 'bg-sky-500'
                    )}
                    style={{
                      width: `${Math.min(100, (progress.current / progress.target) * 100)}%`,
                    }}
                  />
                </div>
                <span className="text-xs text-zinc-400 shrink-0">
                  {progress.current}/{progress.target}{progress.unit}
                </span>
              </div>
            )}
          </div>
        </div>
        <span className="text-sm text-zinc-500 shrink-0 ml-2">{points}pt</span>
      </div>

      <LateWarningModal
        isOpen={showLateWarning}
        onClose={() => setShowLateWarning(false)}
        onConfirm={handleConfirmLate}
        message={lateWarning || `It's past ${mustCompleteBefore}. This will be marked as late.`}
      />
    </>
  );
}
