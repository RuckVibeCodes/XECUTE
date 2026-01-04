'use client';

import { useEffect, useState, useCallback } from 'react';
import { Trophy, X, Share2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PRCelebrationProps {
  exerciseName: string;
  newWeight: number;
  previousWeight: number | null;
  reps: number;
  onClose: () => void;
}

// Confetti particle
interface Particle {
  id: number;
  x: number;
  y: number;
  color: string;
  rotation: number;
  scale: number;
  velocityX: number;
  velocityY: number;
}

// Sound effect for PR
function playPRSound() {
  if (typeof window === 'undefined') return;

  try {
    const audioContext = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();

    // Triumphant fanfare - rising notes
    const notes = [523, 659, 784, 1047]; // C, E, G, High C
    const durations = [0.15, 0.15, 0.15, 0.3];

    notes.forEach((freq, i) => {
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      oscillator.frequency.value = freq;
      oscillator.type = 'sine';

      const startTime = audioContext.currentTime + (i * 0.12);
      gainNode.gain.setValueAtTime(0.3, startTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + durations[i]);

      oscillator.start(startTime);
      oscillator.stop(startTime + durations[i]);
    });
  } catch {
    // Audio not supported
  }
}

// Generate confetti colors
const CONFETTI_COLORS = [
  '#fbbf24', // amber-400
  '#f59e0b', // amber-500
  '#d97706', // amber-600
  '#0ea5e9', // sky-500
  '#38bdf8', // sky-400
  '#ffffff', // white
  '#a855f7', // purple-500
  '#ec4899', // pink-500
];

export function PRCelebration({
  exerciseName,
  newWeight,
  previousWeight,
  reps,
  onClose,
}: PRCelebrationProps) {
  const [particles, setParticles] = useState<Particle[]>([]);
  const [showContent, setShowContent] = useState(false);
  const improvement = previousWeight ? newWeight - previousWeight : newWeight;

  // Generate confetti particles
  const generateConfetti = useCallback(() => {
    const newParticles: Particle[] = [];
    for (let i = 0; i < 100; i++) {
      newParticles.push({
        id: i,
        x: Math.random() * 100,
        y: -10 - Math.random() * 20,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        rotation: Math.random() * 360,
        scale: 0.5 + Math.random() * 0.5,
        velocityX: (Math.random() - 0.5) * 3,
        velocityY: 2 + Math.random() * 3,
      });
    }
    setParticles(newParticles);
  }, []);

  // Initialize celebration
  useEffect(() => {
    playPRSound();
    generateConfetti();

    // Vibrate if supported
    if ('vibrate' in navigator) {
      navigator.vibrate([100, 50, 100, 50, 200]);
    }

    // Show content with delay for animation
    const timer = setTimeout(() => setShowContent(true), 100);
    return () => clearTimeout(timer);
  }, [generateConfetti]);

  // Animate confetti
  useEffect(() => {
    if (particles.length === 0) return;

    const interval = setInterval(() => {
      setParticles(prev =>
        prev
          .map(p => ({
            ...p,
            y: p.y + p.velocityY,
            x: p.x + p.velocityX,
            rotation: p.rotation + 5,
            velocityY: p.velocityY + 0.1, // gravity
          }))
          .filter(p => p.y < 120) // Remove particles that fell off screen
      );
    }, 16);

    return () => clearInterval(interval);
  }, [particles.length]);

  // Auto-close after 5 seconds
  useEffect(() => {
    const timer = setTimeout(onClose, 5000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const handleShare = async () => {
    const text = `🏆 NEW PR!\n\n${exerciseName}\n${newWeight} lbs × ${reps} reps${previousWeight ? `\n+${improvement} lbs improvement!` : ''}\n\nTracked with XECUTE`;

    if (navigator.share) {
      try {
        await navigator.share({ text });
      } catch {
        // User cancelled or share failed
      }
    } else {
      // Fallback to clipboard
      await navigator.clipboard.writeText(text);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 backdrop-blur-sm">
      {/* Confetti */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {particles.map(particle => (
          <div
            key={particle.id}
            className="absolute w-3 h-3 rounded-sm"
            style={{
              left: `${particle.x}%`,
              top: `${particle.y}%`,
              backgroundColor: particle.color,
              transform: `rotate(${particle.rotation}deg) scale(${particle.scale})`,
              opacity: Math.max(0, 1 - particle.y / 100),
            }}
          />
        ))}
      </div>

      {/* Close button */}
      <button
        onClick={onClose}
        className="absolute top-4 right-4 p-2 text-zinc-500 hover:text-white z-10"
      >
        <X className="h-6 w-6" />
      </button>

      {/* Content */}
      <div className={cn(
        'relative text-center px-6 transition-all duration-500',
        showContent ? 'opacity-100 scale-100' : 'opacity-0 scale-90'
      )}>
        {/* Trophy icon with glow */}
        <div className="relative inline-block mb-6">
          <div className="absolute inset-0 bg-amber-500/30 blur-3xl rounded-full scale-150" />
          <div className="relative bg-gradient-to-br from-amber-400 to-amber-600 p-6 rounded-full">
            <Trophy className="h-16 w-16 text-white" />
          </div>
        </div>

        {/* Text */}
        <h1 className="text-4xl font-bold text-white mb-2">NEW PR!</h1>
        <p className="text-xl text-zinc-400 mb-6">{exerciseName}</p>

        {/* Weight display */}
        <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-6 mb-6">
          <div className="text-6xl font-bold text-amber-400 mb-1">
            {newWeight}
            <span className="text-3xl text-zinc-500 ml-2">lbs</span>
          </div>
          <div className="text-lg text-zinc-500">
            × {reps} reps
          </div>
          {previousWeight && (
            <div className="mt-4 pt-4 border-t border-zinc-800">
              <span className="text-emerald-400 font-semibold text-lg">
                +{improvement} lbs
              </span>
              <span className="text-zinc-500 ml-2">
                from previous {previousWeight} lbs
              </span>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-3 justify-center">
          <button
            onClick={handleShare}
            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-zinc-800 text-white font-medium hover:bg-zinc-700 transition-colors"
          >
            <Share2 className="h-5 w-5" />
            Share
          </button>
          <button
            onClick={onClose}
            className="px-8 py-3 rounded-xl bg-amber-500 text-black font-semibold hover:bg-amber-400 transition-colors"
          >
            Let&apos;s Go!
          </button>
        </div>
      </div>
    </div>
  );
}
