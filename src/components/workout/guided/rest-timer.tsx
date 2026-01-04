'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Plus, Minus, Play, Pause, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { cn } from '@/lib/utils';

interface RestTimerProps {
  initialSeconds: number;
  exerciseName: string;
  nextSetNumber: number;
  totalSets: number;
  onComplete: () => void;
  onSkip: () => void;
}

// Audio context for generating beeps
function createBeep(frequency: number, duration: number, volume: number = 0.5): void {
  if (typeof window === 'undefined') return;

  try {
    const audioContext = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.frequency.value = frequency;
    oscillator.type = 'sine';

    gainNode.gain.setValueAtTime(volume, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + duration);
  } catch {
    // Audio not supported
  }
}

export function RestTimer({
  initialSeconds,
  exerciseName,
  nextSetNumber,
  totalSets,
  onComplete,
  onSkip,
}: RestTimerProps) {
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const [isPaused, setIsPaused] = useState(false);
  const [totalSeconds, setTotalSeconds] = useState(initialSeconds);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const hasPlayedRef = useRef<Set<number>>(new Set());

  // Calculate progress percentage
  const progress = ((totalSeconds - secondsLeft) / totalSeconds) * 100;

  // Format time display
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Play countdown beeps
  const playCountdownBeep = useCallback((seconds: number) => {
    if (!audioEnabled || hasPlayedRef.current.has(seconds)) return;
    hasPlayedRef.current.add(seconds);

    if (seconds === 10) {
      // 10 second warning - lower pitch
      createBeep(440, 0.15, 0.4);
    } else if (seconds <= 5 && seconds > 0) {
      // Last 5 seconds - medium pitch beeps
      createBeep(660, 0.1, 0.5);
    } else if (seconds === 0) {
      // Done - higher pitch double beep
      createBeep(880, 0.15, 0.6);
      setTimeout(() => createBeep(880, 0.2, 0.6), 200);
    }
  }, [audioEnabled]);

  // Timer countdown
  useEffect(() => {
    if (isPaused || secondsLeft <= 0) return;

    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        const newValue = prev - 1;
        if (newValue <= 10) {
          playCountdownBeep(newValue);
        }
        if (newValue <= 0) {
          onComplete();
          return 0;
        }
        return newValue;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isPaused, secondsLeft, onComplete, playCountdownBeep]);

  // Add/subtract time
  const adjustTime = useCallback((delta: number) => {
    setSecondsLeft((prev) => Math.max(0, prev + delta));
    setTotalSeconds((prev) => Math.max(delta, prev + delta));
    // Reset played beeps when time changes
    hasPlayedRef.current.clear();
  }, []);

  // Vibrate when timer completes (if supported)
  useEffect(() => {
    if (secondsLeft === 0 && 'vibrate' in navigator) {
      navigator.vibrate([200, 100, 200]);
    }
  }, [secondsLeft]);

  // Determine if in countdown mode (last 10 seconds)
  const isCountdown = secondsLeft <= 10 && secondsLeft > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm">
      <div className="w-full max-w-sm px-6">
        {/* Header */}
        <div className="text-center mb-8">
          <p className="text-zinc-500 text-sm uppercase tracking-wide mb-1">Rest Time</p>
          <h2 className="text-white text-lg font-medium">{exerciseName}</h2>
          <p className="text-zinc-400 text-sm mt-1">
            Set {nextSetNumber} of {totalSets} up next
          </p>
        </div>

        {/* Circular Timer */}
        <div className="relative flex items-center justify-center mb-8">
          {/* Background circle */}
          <svg className="w-56 h-56 -rotate-90">
            <circle
              cx="112"
              cy="112"
              r="100"
              fill="none"
              stroke="#27272a"
              strokeWidth="8"
            />
            {/* Progress circle */}
            <circle
              cx="112"
              cy="112"
              r="100"
              fill="none"
              stroke={isCountdown ? '#f59e0b' : '#0ea5e9'}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 100}
              strokeDashoffset={2 * Math.PI * 100 * (1 - progress / 100)}
              className="transition-all duration-1000 ease-linear"
            />
          </svg>

          {/* Time display */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={cn(
              'text-6xl font-bold tabular-nums transition-colors',
              isCountdown ? 'text-amber-400' : 'text-white'
            )}>
              {formatTime(secondsLeft)}
            </span>
            {isPaused && (
              <span className="text-sky-400 text-sm mt-2">Paused</span>
            )}
            {isCountdown && !isPaused && (
              <span className="text-amber-400 text-sm mt-2">Get Ready!</span>
            )}
          </div>
        </div>

        {/* Time adjustment buttons */}
        <div className="flex items-center justify-center gap-4 mb-8">
          <button
            onClick={() => adjustTime(-15)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-zinc-800 text-zinc-300 active:bg-zinc-700"
          >
            <Minus className="h-4 w-4" />
            <span className="text-sm">15s</span>
          </button>

          <button
            onClick={() => setIsPaused(!isPaused)}
            className={cn(
              'flex h-14 w-14 items-center justify-center rounded-full',
              isPaused ? 'bg-sky-500 text-white' : 'bg-zinc-800 text-zinc-300'
            )}
          >
            {isPaused ? (
              <Play className="h-6 w-6 ml-0.5" />
            ) : (
              <Pause className="h-6 w-6" />
            )}
          </button>

          <button
            onClick={() => adjustTime(15)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-zinc-800 text-zinc-300 active:bg-zinc-700"
          >
            <Plus className="h-4 w-4" />
            <span className="text-sm">15s</span>
          </button>
        </div>

        {/* Audio toggle and Skip */}
        <div className="flex gap-3">
          <button
            onClick={() => setAudioEnabled(!audioEnabled)}
            className={cn(
              'flex items-center justify-center gap-2 py-4 px-4 rounded-2xl font-medium',
              audioEnabled ? 'bg-zinc-800 text-white' : 'bg-zinc-800/50 text-zinc-500'
            )}
          >
            {audioEnabled ? (
              <Volume2 className="h-5 w-5" />
            ) : (
              <VolumeX className="h-5 w-5" />
            )}
          </button>
          <button
            onClick={onSkip}
            className="flex-1 flex items-center justify-center gap-2 py-4 rounded-2xl bg-zinc-800 text-white font-medium active:bg-zinc-700"
          >
            <SkipForward className="h-5 w-5" />
            Skip Rest
          </button>
        </div>
      </div>
    </div>
  );
}
