'use client';

import { useState } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { NumPad } from './num-pad';
import type { ExerciseSet } from '@/lib/types';

interface SetInputModalProps {
  setNumber: number;
  totalSets: number;
  targetReps: string;
  lastPerformance?: ExerciseSet | null;
  onSave: (set: ExerciseSet) => void;
  onClose: () => void;
}

type InputStep = 'weight' | 'reps' | 'rpe';

const RPE_OPTIONS = [
  { value: 6, label: '6', description: 'Could do 4+ more' },
  { value: 7, label: '7', description: 'Could do 3 more' },
  { value: 8, label: '8', description: 'Could do 2 more' },
  { value: 9, label: '9', description: 'Could do 1 more' },
  { value: 10, label: '10', description: 'Max effort' },
];

export function SetInputModal({
  setNumber,
  totalSets,
  targetReps,
  lastPerformance,
  onSave,
  onClose,
}: SetInputModalProps) {
  const [step, setStep] = useState<InputStep>('weight');
  const [weight, setWeight] = useState(lastPerformance?.weight?.toString() || '');
  const [reps, setReps] = useState('');
  const [rpe, setRpe] = useState<number | null>(null);

  const handleWeightDone = () => {
    setStep('reps');
  };

  const handleRepsDone = () => {
    setStep('rpe');
  };

  const handleRpeSelect = (value: number) => {
    setRpe(value);
    // Auto-save after RPE selection
    onSave({
      weight: weight ? parseFloat(weight) : null,
      reps: parseInt(reps) || 0,
      rpe: value,
    });
  };

  const handleSkipRpe = () => {
    onSave({
      weight: weight ? parseFloat(weight) : null,
      reps: parseInt(reps) || 0,
      rpe: null,
    });
  };

  const goBack = () => {
    if (step === 'reps') setStep('weight');
    if (step === 'rpe') setStep('reps');
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-zinc-800">
        <button
          onClick={step === 'weight' ? onClose : goBack}
          className="flex h-10 w-10 items-center justify-center rounded-full text-zinc-400 hover:text-white"
        >
          {step === 'weight' ? <X className="h-6 w-6" /> : <ChevronLeft className="h-6 w-6" />}
        </button>

        <div className="text-center">
          <p className="text-xs text-zinc-500 uppercase tracking-wide">Set {setNumber} of {totalSets}</p>
          <p className="text-sm text-zinc-400">Target: {targetReps} reps</p>
        </div>

        <div className="w-10" /> {/* Spacer for centering */}
      </div>

      {/* Progress dots */}
      <div className="flex justify-center gap-2 py-4">
        {(['weight', 'reps', 'rpe'] as InputStep[]).map((s) => (
          <div
            key={s}
            className={cn(
              'h-2 w-2 rounded-full transition-colors',
              step === s ? 'bg-sky-500' : s === 'weight' || (s === 'reps' && step !== 'weight') || step === 'rpe' ? 'bg-zinc-600' : 'bg-zinc-800'
            )}
          />
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col justify-start pt-8 px-6 pb-safe">
        {step === 'weight' && (
          <div className="animate-in fade-in slide-in-from-right-4 duration-200">
            <NumPad
              value={weight}
              onChange={setWeight}
              onDone={handleWeightDone}
              maxLength={4}
              allowDecimal={true}
              label="Weight"
              unit="lbs"
            />
            {lastPerformance?.weight && (
              <p className="text-center text-sm text-zinc-500 mt-4">
                Last time: {lastPerformance.weight} lbs
              </p>
            )}
          </div>
        )}

        {step === 'reps' && (
          <div className="animate-in fade-in slide-in-from-right-4 duration-200">
            <NumPad
              value={reps}
              onChange={setReps}
              onDone={handleRepsDone}
              maxLength={3}
              allowDecimal={false}
              label="Reps"
            />
            {lastPerformance?.reps && (
              <p className="text-center text-sm text-zinc-500 mt-4">
                Last time: {lastPerformance.reps} reps
              </p>
            )}
          </div>
        )}

        {step === 'rpe' && (
          <div className="animate-in fade-in slide-in-from-right-4 duration-200">
            <div className="text-center mb-8">
              <p className="text-sm text-zinc-500 mb-2">Rate of Perceived Exertion</p>
              <p className="text-4xl font-light text-white">
                {weight} lbs × {reps}
              </p>
            </div>

            <div className="space-y-3">
              {RPE_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  onClick={() => handleRpeSelect(option.value)}
                  className={cn(
                    'w-full flex items-center justify-between px-5 py-4 rounded-2xl border transition-all active:scale-[0.98]',
                    rpe === option.value
                      ? 'border-sky-500 bg-sky-500/10'
                      : 'border-zinc-800 bg-zinc-900/50 hover:border-zinc-700'
                  )}
                >
                  <div className="flex items-center gap-4">
                    <span className={cn(
                      'text-2xl font-semibold',
                      option.value >= 9 ? 'text-red-400' : option.value >= 8 ? 'text-amber-400' : 'text-sky-400'
                    )}>
                      {option.label}
                    </span>
                    <span className="text-zinc-400">{option.description}</span>
                  </div>
                  <ChevronRight className="h-5 w-5 text-zinc-600" />
                </button>
              ))}
            </div>

            <button
              onClick={handleSkipRpe}
              className="w-full mt-4 py-3 text-zinc-500 hover:text-zinc-400 text-sm"
            >
              Skip RPE
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
