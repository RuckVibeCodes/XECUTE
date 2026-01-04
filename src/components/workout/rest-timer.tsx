'use client';

import { useState, useEffect, useCallback } from 'react';
import { X, Plus, Minus, Volume2, VolumeX } from 'lucide-react';
import { cn } from '@/lib/utils';

interface RestTimerProps {
  duration: number; // in seconds
  onComplete: () => void;
  onSkip: () => void;
  nextExercise?: string;
}

export function RestTimer({ duration, onComplete, onSkip, nextExercise }: RestTimerProps) {
  const [timeLeft, setTimeLeft] = useState(duration);
  const [isMuted, setIsMuted] = useState(false);

  // Play beep sound
  const playBeep = useCallback((count: number = 1, frequency: number = 800) => {
    if (isMuted || typeof window === 'undefined') return;

    try {
      const audioContext = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();

      for (let i = 0; i < count; i++) {
        setTimeout(() => {
          const oscillator = audioContext.createOscillator();
          const gainNode = audioContext.createGain();

          oscillator.connect(gainNode);
          gainNode.connect(audioContext.destination);

          oscillator.frequency.value = frequency;
          oscillator.type = 'sine';

          gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
          gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);

          oscillator.start(audioContext.currentTime);
          oscillator.stop(audioContext.currentTime + 0.2);
        }, i * 300);
      }
    } catch (error) {
      console.error('Audio playback error:', error);
    }
  }, [isMuted]);

  // Timer countdown
  useEffect(() => {
    if (timeLeft <= 0) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        const newTime = prev - 1;

        // Warning beeps at 10, 5, 3, 2, 1 seconds
        if (newTime === 10) playBeep(1, 600);
        if (newTime === 5) playBeep(1, 700);
        if (newTime === 3) playBeep(1, 800);
        if (newTime === 2) playBeep(1, 800);
        if (newTime === 1) playBeep(1, 800);
        if (newTime === 0) playBeep(3, 1000); // Final beeps

        return newTime;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [timeLeft, playBeep]);

  // Auto-complete when timer ends
  useEffect(() => {
    if (timeLeft === 0) {
      const timeout = setTimeout(onComplete, 1000);
      return () => clearTimeout(timeout);
    }
  }, [timeLeft, onComplete]);

  // Add/remove time
  const addTime = (seconds: number) => {
    setTimeLeft((prev) => Math.max(0, prev + seconds));
  };

  // Format time display
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Progress percentage
  const progress = ((duration - timeLeft) / duration) * 100;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-sm">
      <div className="w-full max-w-sm p-6 text-center">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <button
            onClick={() => setIsMuted(!isMuted)}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-700 text-zinc-400 hover:border-zinc-600 hover:text-white"
          >
            {isMuted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </button>

          <p className="text-sm uppercase tracking-wide text-zinc-500">Rest</p>

          <button
            onClick={onSkip}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-700 text-zinc-400 hover:border-zinc-600 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Timer circle */}
        <div className="relative mx-auto mb-8 h-48 w-48">
          {/* Background circle */}
          <svg className="h-full w-full -rotate-90">
            <circle
              cx="96"
              cy="96"
              r="88"
              fill="none"
              stroke="rgb(39 39 42)" // zinc-800
              strokeWidth="8"
            />
            <circle
              cx="96"
              cy="96"
              r="88"
              fill="none"
              stroke={timeLeft <= 10 ? 'rgb(239 68 68)' : 'rgb(14 165 233)'} // red-500 or sky-500
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 88}
              strokeDashoffset={2 * Math.PI * 88 * (1 - progress / 100)}
              className="transition-all duration-1000"
            />
          </svg>

          {/* Time display */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span
              className={cn(
                'text-5xl font-bold tabular-nums',
                timeLeft <= 10 ? 'text-red-400' : 'text-white'
              )}
            >
              {formatTime(timeLeft)}
            </span>
            {timeLeft === 0 && (
              <span className="mt-2 text-lg font-medium text-green-400">GO!</span>
            )}
          </div>
        </div>

        {/* Time adjusters */}
        <div className="mb-8 flex items-center justify-center gap-4">
          <button
            onClick={() => addTime(-30)}
            className="flex h-12 w-12 items-center justify-center rounded-full border border-zinc-700 text-zinc-400 hover:border-zinc-600 hover:text-white active:scale-95"
          >
            <Minus className="h-5 w-5" />
          </button>
          <span className="text-sm text-zinc-500">30s</span>
          <button
            onClick={() => addTime(30)}
            className="flex h-12 w-12 items-center justify-center rounded-full border border-zinc-700 text-zinc-400 hover:border-zinc-600 hover:text-white active:scale-95"
          >
            <Plus className="h-5 w-5" />
          </button>
        </div>

        {/* Next exercise preview */}
        {nextExercise && (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
            <p className="text-xs uppercase tracking-wide text-zinc-500">Next Up</p>
            <p className="mt-1 font-medium text-white">{nextExercise}</p>
          </div>
        )}

        {/* Skip button */}
        <button
          onClick={onSkip}
          className="mt-6 w-full rounded-xl border border-zinc-700 py-3 text-zinc-400 hover:border-zinc-600 hover:text-white"
        >
          Skip Rest
        </button>
      </div>
    </div>
  );
}
