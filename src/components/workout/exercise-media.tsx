'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Play, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { hasExerciseMedia } from '@/lib/exercises/musclewiki';
import type { Gender } from '@/lib/exercises/musclewiki';

interface ExerciseMediaProps {
  exerciseId: string;
  exerciseName: string;
  gender?: Gender;
  className?: string;
  directVideoUrl?: string; // Direct URL from MuscleWiki API for dynamically generated exercises
  fullWidth?: boolean; // For guided mode - no button wrapper, auto-plays video
}

/**
 * Displays exercise demonstration media from MuscleWiki
 * Shows a thumbnail that expands to full view with video on tap
 */
export function ExerciseMedia({
  exerciseId,
  exerciseName,
  gender = 'male',
  className,
  directVideoUrl,
  fullWidth = false,
}: ExerciseMediaProps) {
  const [showFullscreen, setShowFullscreen] = useState(false);
  const [showVideo, setShowVideo] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [videoLoaded, setVideoLoaded] = useState(false);
  const [currentView, setCurrentView] = useState<'front' | 'side'>('front');

  // Check if this exercise has media - either from static mapping or direct URL
  const hasStaticMedia = hasExerciseMedia(exerciseId);
  const hasDirectMedia = !!directVideoUrl;

  if ((!hasStaticMedia && !hasDirectMedia) || imageError) {
    // Show placeholder for fullWidth mode
    if (fullWidth) {
      return (
        <div className={cn('aspect-video w-full bg-zinc-900 flex items-center justify-center', className)}>
          <span className="text-zinc-600 text-sm">No demo available</span>
        </div>
      );
    }
    return null;
  }

  // Use proxy for all media to avoid CORS issues
  const isDirectVideo = hasDirectMedia && directVideoUrl?.endsWith('.mp4');
  const imageUrl = hasStaticMedia
    ? `/api/exercise-media?exercise=${exerciseId}&type=image&gender=${gender}&view=${currentView}`
    : null; // Can't use video URL as image source
  // Proxy direct video URLs through our API to avoid CORS issues
  const videoUrl = directVideoUrl
    ? `/api/exercise-media?url=${encodeURIComponent(directVideoUrl)}`
    : `/api/exercise-media?exercise=${exerciseId}&type=video&gender=${gender}`;

  // Full-width mode - direct video display without button wrapper (for guided mode)
  if (fullWidth) {
    return (
      <div className={cn('relative aspect-video w-full overflow-hidden bg-zinc-900', className)}>
        {isDirectVideo || hasDirectMedia ? (
          <>
            {!videoLoaded && (
              <div className="absolute inset-0 flex items-center justify-center bg-zinc-900">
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
              preload="auto"
              onLoadedData={() => setVideoLoaded(true)}
              onError={() => setImageError(true)}
            />
          </>
        ) : imageUrl ? (
          <Image
            src={imageUrl}
            alt={`${exerciseName} demonstration`}
            fill
            className="object-cover"
            onError={() => setImageError(true)}
          />
        ) : null}
      </div>
    );
  }

  return (
    <>
      {/* Thumbnail */}
      <button
        onClick={() => setShowFullscreen(true)}
        className={cn(
          'relative aspect-video w-full overflow-hidden rounded-lg bg-zinc-800',
          className
        )}
      >
        {isDirectVideo ? (
          <>
            {!videoLoaded && (
              <div className="absolute inset-0 flex items-center justify-center bg-zinc-800">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-zinc-600 border-t-sky-500" />
              </div>
            )}
            <video
              src={videoUrl}
              className={cn("h-full w-full object-cover", !videoLoaded && "opacity-0")}
              muted
              playsInline
              autoPlay
              loop
              poster="" // Prevent browser default poster
              preload="auto"
              onLoadedData={() => setVideoLoaded(true)}
              onError={(e) => {
                console.error('[ExerciseMedia] Video error:', videoUrl, e);
                setImageError(true);
              }}
            />
          </>
        ) : imageUrl ? (
          <Image
            src={imageUrl}
            alt={`${exerciseName} demonstration`}
            fill
            className="object-cover"
            onError={() => setImageError(true)}
          />
        ) : hasDirectMedia ? (
          // Fallback for direct media that isn't .mp4 - try as video anyway (proxied)
          <video
            src={videoUrl}
            className="h-full w-full object-cover"
            muted
            playsInline
            autoPlay
            loop
            preload="auto"
            onError={() => setImageError(true)}
          />
        ) : null}
        <div className="absolute inset-0 flex items-center justify-center bg-black/30">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/20 backdrop-blur">
            <Play className="h-6 w-6 text-white" />
          </div>
        </div>
        <span className="absolute bottom-2 left-2 rounded bg-black/60 px-2 py-1 text-xs text-white">
          How to do it
        </span>
      </button>

      {/* Fullscreen modal */}
      {showFullscreen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-sm">
          <div className="relative w-full max-w-lg p-4">
            {/* Close button */}
            <button
              onClick={() => {
                setShowFullscreen(false);
                setShowVideo(false);
              }}
              className="absolute -top-2 right-2 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-zinc-800 text-white"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Exercise name */}
            <h3 className="mb-4 text-center text-lg font-bold text-white">
              {exerciseName}
            </h3>

            {/* Media display */}
            <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-zinc-900">
              {showVideo || isDirectVideo ? (
                <video
                  src={videoUrl}
                  className="h-full w-full object-contain"
                  autoPlay
                  loop
                  muted
                  playsInline
                  controls={isDirectVideo || showVideo}
                  preload="auto"
                />
              ) : imageUrl ? (
                <Image
                  src={imageUrl}
                  alt={`${exerciseName} demonstration`}
                  fill
                  className="object-contain"
                />
              ) : null}

              {/* View toggle arrows (only for static images) */}
              {!showVideo && !isDirectVideo && imageUrl && (
                <>
                  <button
                    onClick={() => setCurrentView(currentView === 'front' ? 'side' : 'front')}
                    className="absolute left-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-black/50 text-white"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    onClick={() => setCurrentView(currentView === 'front' ? 'side' : 'front')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-black/50 text-white"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                  <span className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded bg-black/60 px-2 py-1 text-xs text-white capitalize">
                    {currentView} view
                  </span>
                </>
              )}
            </div>

            {/* Toggle buttons - only show if we have both image and video options */}
            {!isDirectVideo && imageUrl && (
              <div className="mt-4 flex gap-2">
                <button
                  onClick={() => setShowVideo(false)}
                  className={cn(
                    'flex-1 rounded-lg py-2 text-sm font-medium transition-colors',
                    !showVideo
                      ? 'bg-sky-600 text-white'
                      : 'bg-zinc-800 text-zinc-400 hover:text-white'
                  )}
                >
                  Image
                </button>
                <button
                  onClick={() => setShowVideo(true)}
                  className={cn(
                    'flex-1 rounded-lg py-2 text-sm font-medium transition-colors',
                    showVideo
                      ? 'bg-sky-600 text-white'
                      : 'bg-zinc-800 text-zinc-400 hover:text-white'
                  )}
                >
                  Video
                </button>
              </div>
            )}

            {/* Gender toggle */}
            <div className="mt-3 flex justify-center gap-2">
              <span className="text-xs text-zinc-500">Demonstration:</span>
              <button
                onClick={() => {
                  // This would need to be lifted up to parent to persist
                  // For now, just show current gender
                }}
                className="text-xs text-zinc-400"
              >
                {gender === 'male' ? 'Male' : 'Female'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/**
 * Compact thumbnail version for exercise cards
 */
export function ExerciseMediaThumbnail({
  exerciseId,
  exerciseName,
  gender = 'male',
  onClick,
  directVideoUrl,
}: {
  exerciseId: string;
  exerciseName: string;
  gender?: Gender;
  onClick?: () => void;
  directVideoUrl?: string;
}) {
  const [imageError, setImageError] = useState(false);

  const hasStaticMedia = hasExerciseMedia(exerciseId);
  const hasDirectMedia = !!directVideoUrl;
  const isDirectVideo = hasDirectMedia && directVideoUrl?.endsWith('.mp4');

  if ((!hasStaticMedia && !hasDirectMedia) || imageError) {
    return null;
  }

  const imageUrl = hasStaticMedia
    ? `/api/exercise-media?exercise=${exerciseId}&type=image&gender=${gender}&view=front`
    : null;
  // Proxy direct video URLs through our API to avoid CORS issues
  const videoUrl = directVideoUrl
    ? `/api/exercise-media?url=${encodeURIComponent(directVideoUrl)}`
    : null;

  return (
    <button
      onClick={onClick}
      className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-zinc-800"
    >
      {isDirectVideo && videoUrl ? (
        <video
          src={videoUrl}
          className="h-full w-full object-cover"
          muted
          playsInline
          autoPlay
          loop
          onError={() => setImageError(true)}
        />
      ) : imageUrl ? (
        <Image
          src={imageUrl}
          alt={exerciseName}
          fill
          className="object-cover"
          onError={() => setImageError(true)}
        />
      ) : null}
      <div className="absolute inset-0 flex items-center justify-center bg-black/20">
        <Play className="h-4 w-4 text-white" />
      </div>
    </button>
  );
}
