'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { Trophy, Clock, Dumbbell, Flame, Loader2, Share2, Star } from 'lucide-react';
import { cn } from '@/lib/utils';
import { AnimatedCounter } from '@/components/ui/animated-counter';
import type { EnergyLevel, ExerciseSet } from '@/lib/types';

interface PRRecord {
  exerciseName: string;
  weight: number;
  previousWeight: number | null;
}

interface SessionSummaryProps {
  workoutName: string;
  duration: number; // minutes
  exerciseLogs: Array<{
    exerciseId: string;
    exerciseName: string;
    sets: ExerciseSet[];
  }>;
  prs?: PRRecord[];
  coachMessage?: string | null;
  isLoadingCoach?: boolean;
  isSubmitting: boolean;
  onComplete: (energyLevel?: EnergyLevel, notes?: string) => void;
}

const ENERGY_LEVELS: Array<{ value: EnergyLevel; emoji: string; label: string }> = [
  { value: 1, emoji: '😵', label: 'Destroyed' },
  { value: 2, emoji: '😓', label: 'Tough' },
  { value: 3, emoji: '💪', label: 'Solid' },
  { value: 4, emoji: '🔥', label: 'Strong' },
  { value: 5, emoji: '⚡', label: 'Crushing it' },
];

export function SessionSummary({
  workoutName,
  duration,
  exerciseLogs,
  prs = [],
  coachMessage,
  isLoadingCoach,
  isSubmitting,
  onComplete,
}: SessionSummaryProps) {
  const [energyLevel, setEnergyLevel] = useState<EnergyLevel | null>(null);
  const [notes, setNotes] = useState('');
  const [showConfetti, setShowConfetti] = useState(true);
  const [shareStatus, setShareStatus] = useState<'idle' | 'copied'>('idle');

  // Calculate stats
  const totalSets = exerciseLogs.reduce((sum, log) => sum + log.sets.length, 0);
  const totalVolume = exerciseLogs.reduce(
    (sum, log) =>
      sum + log.sets.reduce((s, set) => s + (set.weight || 0) * set.reps, 0),
    0
  );
  const exercisesCompleted = exerciseLogs.length;

  // Hide confetti after animation
  useEffect(() => {
    const timer = setTimeout(() => setShowConfetti(false), 3000);
    return () => clearTimeout(timer);
  }, []);

  const handleComplete = () => {
    onComplete(energyLevel || undefined, notes.trim() || undefined);
  };

  const handleShare = async () => {
    const prText = prs.length > 0
      ? `\n\n🏆 PRs Hit:\n${prs.map(pr => `• ${pr.exerciseName}: ${pr.weight} lbs${pr.previousWeight ? ` (+${pr.weight - pr.previousWeight})` : ''}`).join('\n')}`
      : '';

    const text = `💪 Workout Complete!\n\n${workoutName}\n⏱ ${duration} min | 🏋️ ${totalSets} sets | 📊 ${totalVolume.toLocaleString()} lbs${prText}\n\nTracked with XECUTE`;

    if (navigator.share) {
      try {
        await navigator.share({ text });
      } catch {
        // User cancelled share
      }
    } else {
      await navigator.clipboard.writeText(text);
      setShareStatus('copied');
      setTimeout(() => setShareStatus('idle'), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black overflow-y-auto">
      {/* Confetti effect */}
      {showConfetti && (
        <div className="fixed inset-0 pointer-events-none z-10">
          {Array.from({ length: 50 }).map((_, i) => (
            <div
              key={i}
              className="absolute animate-confetti"
              style={{
                left: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 0.5}s`,
                backgroundColor: ['#22c55e', '#3b82f6', '#f59e0b', '#ec4899', '#8b5cf6'][
                  Math.floor(Math.random() * 5)
                ],
              }}
            />
          ))}
        </div>
      )}

      <div className="flex-1 px-5 py-8">
        {/* Success header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center h-20 w-20 rounded-full bg-emerald-500/20 mb-4">
            <Trophy className="h-10 w-10 text-emerald-400" />
          </div>
          <h1 className="text-2xl font-bold text-white mb-1">Workout Complete!</h1>
          <p className="text-zinc-400">{workoutName}</p>

          {/* Share button */}
          <button
            onClick={handleShare}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-zinc-800 text-zinc-300 hover:bg-zinc-700 transition-colors"
          >
            <Share2 className="h-4 w-4" />
            {shareStatus === 'copied' ? 'Copied!' : 'Share'}
          </button>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 gap-3 mb-8">
          <div className="p-4 rounded-2xl bg-zinc-900/80 border border-zinc-800">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="h-4 w-4 text-sky-400" />
              <span className="text-xs text-zinc-500 uppercase tracking-wide">Duration</span>
            </div>
            <p className="text-2xl font-bold text-white">
              <AnimatedCounter value={duration} duration={800} /> min
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-zinc-900/80 border border-zinc-800">
            <div className="flex items-center gap-2 mb-2">
              <Dumbbell className="h-4 w-4 text-amber-400" />
              <span className="text-xs text-zinc-500 uppercase tracking-wide">Exercises</span>
            </div>
            <p className="text-2xl font-bold text-white">
              <AnimatedCounter value={exercisesCompleted} duration={600} />
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-zinc-900/80 border border-zinc-800">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-sky-400 text-sm">×</span>
              <span className="text-xs text-zinc-500 uppercase tracking-wide">Sets</span>
            </div>
            <p className="text-2xl font-bold text-white">
              <AnimatedCounter value={totalSets} duration={700} />
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-zinc-900/80 border border-zinc-800">
            <div className="flex items-center gap-2 mb-2">
              <Flame className="h-4 w-4 text-red-400" />
              <span className="text-xs text-zinc-500 uppercase tracking-wide">Volume</span>
            </div>
            <p className="text-2xl font-bold text-white">
              <AnimatedCounter
                value={totalVolume}
                duration={1000}
                formatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v.toString()}
              />
              <span className="text-base font-normal text-zinc-500 ml-1">lbs</span>
            </p>
          </div>
        </div>

        {/* PRs Section */}
        {prs.length > 0 && (
          <div className="mb-8 p-4 rounded-2xl bg-gradient-to-br from-amber-500/10 to-amber-600/5 border border-amber-500/20">
            <div className="flex items-center gap-2 mb-4">
              <Star className="h-5 w-5 text-amber-400 fill-amber-400" />
              <h3 className="font-semibold text-amber-400">Personal Records</h3>
            </div>
            <div className="space-y-3">
              {prs.map((pr, i) => (
                <div key={i} className="flex items-center justify-between">
                  <span className="text-white">{pr.exerciseName}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-bold text-amber-400">{pr.weight} lbs</span>
                    {pr.previousWeight && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400">
                        +{pr.weight - pr.previousWeight}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Coach X message */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-3">
            <Image
              src="/images/coach-x-avatar.png"
              alt="Coach X"
              width={40}
              height={40}
              className="h-10 w-10 rounded-full"
            />
            <span className="text-sm font-medium text-violet-400">Coach X</span>
          </div>
          <div className="p-4 rounded-2xl bg-violet-500/10 border border-violet-500/20">
            {isLoadingCoach ? (
              <div className="flex items-center gap-2 text-zinc-400">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-sm">Coach X is reviewing your workout...</span>
              </div>
            ) : coachMessage ? (
              <p className="text-sm text-zinc-200 leading-relaxed">{coachMessage}</p>
            ) : (
              <p className="text-sm text-zinc-200 leading-relaxed">
                Solid work today. {totalVolume > 10000 ? 'That\'s some serious volume.' : 'Every rep counts.'} Get your protein in and rest up.
              </p>
            )}
          </div>
        </div>

        {/* Energy level */}
        <div className="mb-6">
          <p className="text-sm font-medium text-zinc-400 mb-3">How do you feel?</p>
          <div className="flex justify-between gap-2">
            {ENERGY_LEVELS.map((level) => (
              <button
                key={level.value}
                onClick={() => setEnergyLevel(level.value)}
                className={cn(
                  'flex-1 flex flex-col items-center gap-1 py-3 rounded-xl border transition-all active:scale-95',
                  energyLevel === level.value
                    ? 'border-sky-500 bg-sky-500/10'
                    : 'border-zinc-800 bg-zinc-900/50'
                )}
              >
                <span className="text-2xl">{level.emoji}</span>
                <span className={cn(
                  'text-xs',
                  energyLevel === level.value ? 'text-sky-400' : 'text-zinc-500'
                )}>
                  {level.label}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Notes */}
        <div className="mb-6">
          <p className="text-sm font-medium text-zinc-400 mb-3">Notes (optional)</p>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="How did the workout feel? Any PRs?"
            className="w-full h-24 px-4 py-3 rounded-xl border border-zinc-800 bg-zinc-900/50 text-white placeholder:text-zinc-600 focus:border-sky-500 focus:outline-none resize-none"
          />
        </div>
      </div>

      {/* Complete button */}
      <div className="px-5 pb-safe pt-4 border-t border-zinc-800 bg-black/80 backdrop-blur-lg">
        <button
          onClick={handleComplete}
          disabled={isSubmitting}
          className={cn(
            'w-full flex items-center justify-center gap-2 py-4 rounded-2xl font-semibold text-lg transition-all',
            isSubmitting
              ? 'bg-zinc-700 text-zinc-400 cursor-not-allowed'
              : 'bg-emerald-500 text-white active:scale-[0.98]'
          )}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              Saving...
            </>
          ) : (
            'Done'
          )}
        </button>
      </div>

      <style jsx>{`
        @keyframes confetti {
          0% {
            transform: translateY(-10vh) rotate(0deg);
            opacity: 1;
          }
          100% {
            transform: translateY(100vh) rotate(720deg);
            opacity: 0;
          }
        }
        .animate-confetti {
          width: 10px;
          height: 10px;
          animation: confetti 3s ease-out forwards;
        }
      `}</style>
    </div>
  );
}
