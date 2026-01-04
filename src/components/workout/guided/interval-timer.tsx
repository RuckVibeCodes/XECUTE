'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Play, Pause, RotateCcw, X, Volume2, VolumeX, Flame, Wind } from 'lucide-react';
import { cn } from '@/lib/utils';

// Preset interval configurations
export interface IntervalPreset {
  name: string;
  workSeconds: number;
  restSeconds: number;
  rounds: number;
  description: string;
}

export const INTERVAL_PRESETS: IntervalPreset[] = [
  {
    name: 'Tabata',
    workSeconds: 20,
    restSeconds: 10,
    rounds: 8,
    description: '20s work / 10s rest × 8 rounds (4 min)',
  },
  {
    name: 'HIIT 30/30',
    workSeconds: 30,
    restSeconds: 30,
    rounds: 10,
    description: '30s work / 30s rest × 10 rounds (10 min)',
  },
  {
    name: 'HIIT 40/20',
    workSeconds: 40,
    restSeconds: 20,
    rounds: 8,
    description: '40s work / 20s rest × 8 rounds (8 min)',
  },
  {
    name: 'EMOM',
    workSeconds: 45,
    restSeconds: 15,
    rounds: 10,
    description: '45s work / 15s rest × 10 rounds (10 min)',
  },
  {
    name: 'Sprint Intervals',
    workSeconds: 15,
    restSeconds: 45,
    rounds: 8,
    description: '15s sprint / 45s recover × 8 rounds (8 min)',
  },
];

interface IntervalTimerProps {
  preset?: IntervalPreset;
  onComplete: () => void;
  onClose: () => void;
}

type Phase = 'ready' | 'work' | 'rest' | 'done';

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

// Play work start sound (high pitch triple beep)
function playWorkSound() {
  createBeep(880, 0.1, 0.6);
  setTimeout(() => createBeep(880, 0.1, 0.6), 150);
  setTimeout(() => createBeep(1100, 0.15, 0.7), 300);
}

// Play rest start sound (lower pitch double beep)
function playRestSound() {
  createBeep(440, 0.15, 0.5);
  setTimeout(() => createBeep(330, 0.2, 0.4), 200);
}

// Play countdown beep
function playCountdownBeep() {
  createBeep(660, 0.08, 0.4);
}

// Play completion sound
function playDoneSound() {
  createBeep(523, 0.15, 0.6); // C
  setTimeout(() => createBeep(659, 0.15, 0.6), 150); // E
  setTimeout(() => createBeep(784, 0.15, 0.6), 300); // G
  setTimeout(() => createBeep(1047, 0.25, 0.7), 450); // High C
}

export function IntervalTimer({
  preset = INTERVAL_PRESETS[0],
  onComplete,
  onClose,
}: IntervalTimerProps) {
  const [selectedPreset, setSelectedPreset] = useState<IntervalPreset>(preset);
  const [phase, setPhase] = useState<Phase>('ready');
  const [currentRound, setCurrentRound] = useState(1);
  const [secondsLeft, setSecondsLeft] = useState(3); // 3 second ready countdown
  const [isPaused, setIsPaused] = useState(true);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [showPresets, setShowPresets] = useState(true);
  const hasPlayedRef = useRef<Set<string>>(new Set());

  const { workSeconds, restSeconds, rounds } = selectedPreset;

  // Total workout time
  const totalSeconds = (workSeconds + restSeconds) * rounds;
  const elapsedRounds = currentRound - 1;
  const elapsedInCurrentRound = phase === 'work'
    ? workSeconds - secondsLeft
    : phase === 'rest'
      ? workSeconds + (restSeconds - secondsLeft)
      : 0;
  const totalElapsed = elapsedRounds * (workSeconds + restSeconds) + elapsedInCurrentRound;
  const overallProgress = (totalElapsed / totalSeconds) * 100;

  // Format time display
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Handle phase transitions
  const transitionPhase = useCallback(() => {
    if (phase === 'ready') {
      setPhase('work');
      setSecondsLeft(workSeconds);
      if (audioEnabled) playWorkSound();
    } else if (phase === 'work') {
      setPhase('rest');
      setSecondsLeft(restSeconds);
      if (audioEnabled) playRestSound();
    } else if (phase === 'rest') {
      if (currentRound >= rounds) {
        setPhase('done');
        if (audioEnabled) playDoneSound();
        if ('vibrate' in navigator) {
          navigator.vibrate([200, 100, 200, 100, 200]);
        }
        onComplete();
      } else {
        setCurrentRound((r) => r + 1);
        setPhase('work');
        setSecondsLeft(workSeconds);
        if (audioEnabled) playWorkSound();
      }
    }
    hasPlayedRef.current.clear();
  }, [phase, currentRound, rounds, workSeconds, restSeconds, audioEnabled, onComplete]);

  // Timer countdown
  useEffect(() => {
    if (isPaused || phase === 'done') return;

    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        // Countdown beeps for last 3 seconds
        if (prev <= 3 && prev > 0 && audioEnabled) {
          const key = `${phase}-${currentRound}-${prev}`;
          if (!hasPlayedRef.current.has(key)) {
            hasPlayedRef.current.add(key);
            playCountdownBeep();
          }
        }

        if (prev <= 1) {
          transitionPhase();
          return prev;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isPaused, phase, transitionPhase, audioEnabled, currentRound]);

  // Reset timer
  const handleReset = () => {
    setPhase('ready');
    setCurrentRound(1);
    setSecondsLeft(3);
    setIsPaused(true);
    setShowPresets(true);
    hasPlayedRef.current.clear();
  };

  // Start timer
  const handleStart = () => {
    setShowPresets(false);
    setIsPaused(false);
  };

  // Get phase color
  const getPhaseColor = () => {
    switch (phase) {
      case 'work':
        return 'text-rose-500';
      case 'rest':
        return 'text-emerald-500';
      case 'done':
        return 'text-amber-400';
      default:
        return 'text-sky-500';
    }
  };

  const getPhaseStroke = () => {
    switch (phase) {
      case 'work':
        return '#f43f5e';
      case 'rest':
        return '#10b981';
      case 'done':
        return '#fbbf24';
      default:
        return '#0ea5e9';
    }
  };

  // Calculate progress for current phase
  const phaseTotal = phase === 'ready' ? 3 : phase === 'work' ? workSeconds : restSeconds;
  const phaseProgress = ((phaseTotal - secondsLeft) / phaseTotal) * 100;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-zinc-800">
        <button
          onClick={onClose}
          className="flex h-10 w-10 items-center justify-center rounded-full text-zinc-400 hover:text-white"
        >
          <X className="h-6 w-6" />
        </button>
        <h2 className="text-lg font-semibold text-white">{selectedPreset.name}</h2>
        <button
          onClick={() => setAudioEnabled(!audioEnabled)}
          className={cn(
            'flex h-10 w-10 items-center justify-center rounded-full',
            audioEnabled ? 'text-white' : 'text-zinc-600'
          )}
        >
          {audioEnabled ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
        </button>
      </div>

      {/* Preset Selection */}
      {showPresets && (
        <div className="flex-1 overflow-y-auto px-4 py-6">
          <p className="text-sm text-zinc-500 uppercase tracking-wide mb-4">Select Interval Type</p>
          <div className="space-y-3">
            {INTERVAL_PRESETS.map((p) => (
              <button
                key={p.name}
                onClick={() => setSelectedPreset(p)}
                className={cn(
                  'w-full p-4 rounded-xl border text-left transition-all',
                  selectedPreset.name === p.name
                    ? 'border-sky-500 bg-sky-500/10'
                    : 'border-zinc-800 bg-zinc-900 hover:border-zinc-700'
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium text-white">{p.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs px-2 py-1 rounded bg-rose-500/20 text-rose-400">
                      {p.workSeconds}s
                    </span>
                    <span className="text-xs px-2 py-1 rounded bg-emerald-500/20 text-emerald-400">
                      {p.restSeconds}s
                    </span>
                  </div>
                </div>
                <p className="text-sm text-zinc-500 mt-1">{p.description}</p>
              </button>
            ))}
          </div>

          {/* Start Button */}
          <button
            onClick={handleStart}
            className="w-full mt-6 py-4 rounded-2xl bg-sky-500 text-white font-semibold active:scale-[0.98] transition-transform"
          >
            Start {selectedPreset.name}
          </button>
        </div>
      )}

      {/* Timer Display */}
      {!showPresets && (
        <div className="flex-1 flex flex-col items-center justify-center px-6">
          {/* Phase indicator */}
          <div className={cn('flex items-center gap-2 mb-4', getPhaseColor())}>
            {phase === 'work' && <Flame className="h-6 w-6" />}
            {phase === 'rest' && <Wind className="h-6 w-6" />}
            <span className="text-2xl font-bold uppercase">
              {phase === 'ready' ? 'Get Ready' : phase}
            </span>
          </div>

          {/* Circular Timer */}
          <div className="relative flex items-center justify-center mb-6">
            <svg className="w-64 h-64 -rotate-90">
              <circle
                cx="128"
                cy="128"
                r="115"
                fill="none"
                stroke="#27272a"
                strokeWidth="10"
              />
              <circle
                cx="128"
                cy="128"
                r="115"
                fill="none"
                stroke={getPhaseStroke()}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 115}
                strokeDashoffset={2 * Math.PI * 115 * (1 - phaseProgress / 100)}
                className="transition-all duration-1000 ease-linear"
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={cn('text-7xl font-bold tabular-nums', getPhaseColor())}>
                {secondsLeft}
              </span>
              {phase !== 'done' && phase !== 'ready' && (
                <span className="text-zinc-500 text-sm mt-1">seconds</span>
              )}
            </div>
          </div>

          {/* Round indicator */}
          <div className="flex items-center gap-2 mb-8">
            <span className="text-zinc-500">Round</span>
            <span className="text-2xl font-bold text-white">{currentRound}</span>
            <span className="text-zinc-500">of {rounds}</span>
          </div>

          {/* Overall progress bar */}
          <div className="w-full max-w-xs mb-8">
            <div className="h-2 rounded-full bg-zinc-800 overflow-hidden">
              <div
                className="h-full bg-sky-500 transition-all duration-1000"
                style={{ width: `${overallProgress}%` }}
              />
            </div>
            <p className="text-center text-xs text-zinc-500 mt-2">
              {formatTime(Math.round(totalElapsed))} / {formatTime(totalSeconds)}
            </p>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-4">
            <button
              onClick={handleReset}
              className="flex h-14 w-14 items-center justify-center rounded-full bg-zinc-800 text-zinc-300 active:bg-zinc-700"
            >
              <RotateCcw className="h-6 w-6" />
            </button>

            <button
              onClick={() => setIsPaused(!isPaused)}
              className={cn(
                'flex h-20 w-20 items-center justify-center rounded-full',
                isPaused ? 'bg-sky-500 text-white' : 'bg-zinc-800 text-white'
              )}
            >
              {isPaused ? (
                <Play className="h-8 w-8 ml-1" />
              ) : (
                <Pause className="h-8 w-8" />
              )}
            </button>

            <button
              onClick={onClose}
              className="flex h-14 w-14 items-center justify-center rounded-full bg-zinc-800 text-zinc-300 active:bg-zinc-700"
            >
              <X className="h-6 w-6" />
            </button>
          </div>
        </div>
      )}

      {/* Done screen */}
      {phase === 'done' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/95 px-6">
          <div className="text-6xl mb-4">🎉</div>
          <h2 className="text-3xl font-bold text-white mb-2">Workout Complete!</h2>
          <p className="text-zinc-400 mb-8">
            {rounds} rounds × {workSeconds}s work
          </p>
          <button
            onClick={onClose}
            className="w-full max-w-xs py-4 rounded-2xl bg-sky-500 text-white font-semibold active:scale-[0.98] transition-transform"
          >
            Done
          </button>
        </div>
      )}
    </div>
  );
}
