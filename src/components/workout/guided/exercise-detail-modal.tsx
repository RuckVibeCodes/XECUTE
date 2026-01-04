'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Exercise } from '@/lib/types';
import type { Gender } from '@/lib/exercises/musclewiki';

interface ExerciseDetailModalProps {
  exercise: Exercise;
  gender?: Gender;
  onClose: () => void;
}

export function ExerciseDetailModal({
  exercise,
  gender = 'male',
  onClose,
}: ExerciseDetailModalProps) {
  const [videoLoaded, setVideoLoaded] = useState(false);

  // Build video URL - either direct or through proxy
  const videoUrl = exercise.videoUrl
    ? `/api/exercise-media?url=${encodeURIComponent(exercise.videoUrl)}`
    : `/api/exercise-media?exercise=${exercise.id}&type=video&gender=${gender}`;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal Content - Bottom Sheet Style */}
      <div className="relative w-full max-w-lg bg-zinc-900 rounded-t-3xl max-h-[85vh] flex flex-col animate-in slide-in-from-bottom duration-300">
        {/* Drag Handle */}
        <div className="flex justify-center pt-3 pb-2">
          <div className="w-10 h-1 rounded-full bg-zinc-700" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 pb-4">
          <h2 className="text-xl font-semibold text-white">
            {exercise.name}
          </h2>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-800 text-zinc-400 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 pb-safe">
          {/* Video - Compact */}
          <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-zinc-800 mb-5">
            {!videoLoaded && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-700 border-t-sky-500" />
              </div>
            )}
            <video
              src={videoUrl}
              className={cn('h-full w-full object-cover', !videoLoaded && 'opacity-0')}
              muted
              playsInline
              autoPlay
              loop
              onLoadedData={() => setVideoLoaded(true)}
            />
          </div>

          {/* Equipment & Muscles Tags */}
          <div className="flex flex-wrap gap-2 mb-5">
            {exercise.equipment && (
              <span className="px-3 py-1.5 rounded-full bg-zinc-800 text-sm text-zinc-300">
                {exercise.equipment}
              </span>
            )}
            {exercise.primaryMuscles?.map((muscle) => (
              <span
                key={muscle}
                className="px-3 py-1.5 rounded-full bg-sky-500/20 text-sm text-sky-400"
              >
                {muscle}
              </span>
            ))}
            {exercise.secondaryMuscles?.map((muscle) => (
              <span
                key={muscle}
                className="px-3 py-1.5 rounded-full bg-zinc-800/50 text-sm text-zinc-500"
              >
                {muscle}
              </span>
            ))}
          </div>

          {/* Instructions */}
          {exercise.instructions && exercise.instructions.length > 0 && (
            <div className="mb-6">
              <h3 className="text-sm font-medium text-zinc-400 uppercase tracking-wide mb-4">
                How to Perform
              </h3>
              <ol className="space-y-3">
                {exercise.instructions.map((step, index) => (
                  <li key={index} className="flex gap-3">
                    <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-zinc-800 text-xs font-medium text-zinc-400">
                      {index + 1}
                    </span>
                    <p className="text-zinc-300 text-sm leading-relaxed">{step}</p>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {/* No instructions fallback */}
          {(!exercise.instructions || exercise.instructions.length === 0) && (
            <div className="text-center py-6">
              <p className="text-zinc-500 text-sm">No instructions available for this exercise.</p>
            </div>
          )}

          {/* Close Button */}
          <button
            onClick={onClose}
            className="w-full py-3.5 rounded-xl bg-zinc-800 text-white font-medium mb-4 active:scale-[0.98] transition-transform"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
