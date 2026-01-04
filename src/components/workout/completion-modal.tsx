'use client';

import { useState, useEffect } from 'react';
import { X, Clock, Dumbbell, Zap, Trophy, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { EnergyLevel } from '@/lib/types';

interface CompletionModalProps {
  workoutName: string;
  duration: number;
  exercisesCompleted: number;
  totalExercises: number;
  isSubmitting: boolean;
  onComplete: (energyLevel?: EnergyLevel, notes?: string) => void;
  onClose: () => void;
}

const ENERGY_OPTIONS: { value: EnergyLevel; emoji: string; label: string }[] = [
  { value: 1, emoji: '😫', label: 'Exhausted' },
  { value: 2, emoji: '😓', label: 'Tired' },
  { value: 3, emoji: '😐', label: 'Okay' },
  { value: 4, emoji: '💪', label: 'Strong' },
  { value: 5, emoji: '🔥', label: 'Crushing It' },
];

// Confetti particle
interface Particle {
  x: number;
  y: number;
  size: number;
  color: string;
  velocity: { x: number; y: number };
  rotation: number;
  rotationSpeed: number;
}

function Confetti() {
  const [particles, setParticles] = useState<Particle[]>([]);

  useEffect(() => {
    const colors = ['#38bdf8', '#4ade80', '#fbbf24', '#f472b6', '#a78bfa'];

    // Create initial particles
    const initialParticles: Particle[] = [];
    for (let i = 0; i < 100; i++) {
      initialParticles.push({
        x: Math.random() * window.innerWidth,
        y: -20 - Math.random() * 100,
        size: 4 + Math.random() * 8,
        color: colors[Math.floor(Math.random() * colors.length)],
        velocity: {
          x: (Math.random() - 0.5) * 4,
          y: 2 + Math.random() * 4,
        },
        rotation: Math.random() * 360,
        rotationSpeed: (Math.random() - 0.5) * 10,
      });
    }
    setParticles(initialParticles);

    // Animate particles
    const interval = setInterval(() => {
      setParticles((prev) =>
        prev
          .map((p) => ({
            ...p,
            x: p.x + p.velocity.x,
            y: p.y + p.velocity.y,
            velocity: {
              x: p.velocity.x * 0.99,
              y: p.velocity.y + 0.1,
            },
            rotation: p.rotation + p.rotationSpeed,
          }))
          .filter((p) => p.y < window.innerHeight + 50)
      );
    }, 16);

    // Stop after 3 seconds
    const timeout = setTimeout(() => {
      clearInterval(interval);
    }, 3000);

    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {particles.map((particle, i) => (
        <div
          key={i}
          className="absolute"
          style={{
            left: particle.x,
            top: particle.y,
            width: particle.size,
            height: particle.size,
            backgroundColor: particle.color,
            transform: `rotate(${particle.rotation}deg)`,
            borderRadius: Math.random() > 0.5 ? '50%' : '0',
          }}
        />
      ))}
    </div>
  );
}

export function CompletionModal({
  workoutName,
  duration,
  exercisesCompleted,
  totalExercises,
  isSubmitting,
  onComplete,
  onClose,
}: CompletionModalProps) {
  const [selectedEnergy, setSelectedEnergy] = useState<EnergyLevel | undefined>();
  const [notes, setNotes] = useState('');
  const [showConfetti, setShowConfetti] = useState(true);

  // Hide confetti after animation
  useEffect(() => {
    const timeout = setTimeout(() => setShowConfetti(false), 3000);
    return () => clearTimeout(timeout);
  }, []);

  // Vibrate on mount (if available)
  useEffect(() => {
    if ('vibrate' in navigator) {
      navigator.vibrate([100, 50, 200]);
    }
  }, []);

  const completionRate = Math.round((exercisesCompleted / totalExercises) * 100);
  const isFullCompletion = completionRate === 100;

  return (
    <>
      {showConfetti && <Confetti />}

      <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/90 backdrop-blur-sm p-4">
        <div className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute right-4 top-4 text-zinc-500 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>

          {/* Header */}
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-500/20">
              {isFullCompletion ? (
                <Trophy className="h-8 w-8 text-green-400" />
              ) : (
                <Dumbbell className="h-8 w-8 text-green-400" />
              )}
            </div>
            <h2 className="text-2xl font-bold text-white">
              {isFullCompletion ? 'Workout Complete!' : 'Great Effort!'}
            </h2>
            <p className="mt-1 text-zinc-400">{workoutName}</p>
          </div>

          {/* Stats */}
          <div className="mt-6 grid grid-cols-3 gap-3">
            <div className="rounded-lg bg-zinc-800/50 p-3 text-center">
              <Clock className="mx-auto h-4 w-4 text-sky-400" />
              <p className="mt-1 text-lg font-bold text-white">{duration}</p>
              <p className="text-xs text-zinc-500">minutes</p>
            </div>
            <div className="rounded-lg bg-zinc-800/50 p-3 text-center">
              <Dumbbell className="mx-auto h-4 w-4 text-green-400" />
              <p className="mt-1 text-lg font-bold text-white">
                {exercisesCompleted}/{totalExercises}
              </p>
              <p className="text-xs text-zinc-500">exercises</p>
            </div>
            <div className="rounded-lg bg-zinc-800/50 p-3 text-center">
              <Zap className="mx-auto h-4 w-4 text-yellow-400" />
              <p className="mt-1 text-lg font-bold text-white">{completionRate}%</p>
              <p className="text-xs text-zinc-500">complete</p>
            </div>
          </div>

          {/* Energy level */}
          <div className="mt-6">
            <p className="mb-3 text-sm text-zinc-400">How did it feel?</p>
            <div className="grid grid-cols-5 gap-2">
              {ENERGY_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  onClick={() => setSelectedEnergy(option.value)}
                  className={cn(
                    'flex flex-col items-center gap-1 rounded-lg border p-2 transition-all',
                    selectedEnergy === option.value
                      ? 'border-sky-500 bg-sky-900/20'
                      : 'border-zinc-700 hover:border-zinc-600'
                  )}
                >
                  <span className="text-xl">{option.emoji}</span>
                  <span className="text-[10px] text-zinc-500">{option.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Notes */}
          <div className="mt-4">
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add notes (optional)"
              rows={2}
              className="w-full resize-none rounded-lg border border-zinc-700 bg-zinc-800 p-3 text-sm text-white placeholder:text-zinc-500 focus:border-sky-500 focus:outline-none"
            />
          </div>

          {/* Complete button */}
          <button
            onClick={() => onComplete(selectedEnergy, notes || undefined)}
            disabled={isSubmitting}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 py-4 font-bold text-white hover:bg-green-500 disabled:opacity-50 tap-scale"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Trophy className="h-5 w-5" />
                Save Workout
              </>
            )}
          </button>
        </div>
      </div>
    </>
  );
}
