'use client';

import { useState, useEffect, useRef } from 'react';
import { PhotoSessionWithPhotos } from '@/lib/types';
import { createBrowserClient } from '@/lib/db/supabase';
import { format } from 'date-fns';
import { ChevronDown } from 'lucide-react';

interface WeekMeasurements {
  weight: number | null;
  waist: number | null;
}

interface PhotoComparisonProps {
  sessions: PhotoSessionWithPhotos[];
  showHeader?: boolean;
  measurementsByWeek?: Record<number, WeekMeasurements>;
}

type CompareView = 'front' | 'side';

export function PhotoComparison({ sessions, showHeader = true, measurementsByWeek }: PhotoComparisonProps) {
  const [sliderPosition, setSliderPosition] = useState(50);
  const [beforeIdx, setBeforeIdx] = useState(0);
  const [afterIdx, setAfterIdx] = useState(sessions.length - 1);
  const [view, setView] = useState<CompareView>('front');
  const [beforeUrl, setBeforeUrl] = useState<string | null>(null);
  const [afterUrl, setAfterUrl] = useState<string | null>(null);
  const [showBeforeSelect, setShowBeforeSelect] = useState(false);
  const [showAfterSelect, setShowAfterSelect] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);

  const beforeSession = sessions[beforeIdx];
  const afterSession = sessions[afterIdx];

  const hasViewPhoto = (session: PhotoSessionWithPhotos, v: CompareView) =>
    session.photos.some(p => p.view === v);

  // Load photo URLs when selection changes
  useEffect(() => {
    const supabase = createBrowserClient();

    const beforePhoto = beforeSession?.photos.find(p => p.view === view);
    const afterPhoto = afterSession?.photos.find(p => p.view === view);

    if (beforePhoto) {
      const { data } = supabase.storage
        .from('progress-photos')
        .getPublicUrl(beforePhoto.storage_path);
      setBeforeUrl(data?.publicUrl || null);
    } else {
      setBeforeUrl(null);
    }

    if (afterPhoto) {
      const { data } = supabase.storage
        .from('progress-photos')
        .getPublicUrl(afterPhoto.storage_path);
      setAfterUrl(data?.publicUrl || null);
    } else {
      setAfterUrl(null);
    }
  }, [beforeSession, afterSession, view]);

  const handleMove = (clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const percentage = Math.min(Math.max((x / rect.width) * 100, 0), 100);
    setSliderPosition(percentage);
  };

  const handleMouseDown = () => {
    isDragging.current = true;
  };

  const handleMouseUp = () => {
    isDragging.current = false;
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging.current) return;
    handleMove(e.clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    handleMove(e.touches[0].clientX);
  };

  const formatSessionLabel = (session: PhotoSessionWithPhotos, idx: number) => {
    const date = format(new Date(session.session_date), 'MMM d');
    return `Week ${idx + 1} (${date})`;
  };

  // Not enough sessions to compare
  if (sessions.length < 2) {
    return (
      <div className="space-y-3">
        <h3 className="text-sm font-medium uppercase tracking-wide text-zinc-500">
          Before & After
        </h3>
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/30 p-6 text-center">
          <p className="text-sm text-zinc-400">
            Take photos from at least 2 different weeks to compare your progress.
          </p>
        </div>
      </div>
    );
  }

  const canCompare = beforeUrl && afterUrl;

  return (
    <div className="space-y-3">
      {showHeader && (
        <h3 className="text-sm font-medium uppercase tracking-wide text-zinc-500">
          Before & After
        </h3>
      )}

      {/* View Toggle */}
      <div className="flex gap-2">
        <button
          onClick={() => setView('front')}
          className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
            view === 'front'
              ? 'border-sky-500 bg-sky-900/30 text-sky-400'
              : 'border-zinc-700 bg-zinc-900/30 text-zinc-400 hover:border-zinc-600'
          }`}
        >
          Front
        </button>
        <button
          onClick={() => setView('side')}
          className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
            view === 'side'
              ? 'border-sky-500 bg-sky-900/30 text-sky-400'
              : 'border-zinc-700 bg-zinc-900/30 text-zinc-400 hover:border-zinc-600'
          }`}
        >
          Side
        </button>
      </div>

      {/* Week Selectors */}
      <div className="flex gap-2">
        {/* Before Selector */}
        <div className="relative flex-1">
          <button
            onClick={() => {
              setShowBeforeSelect(!showBeforeSelect);
              setShowAfterSelect(false);
            }}
            className="flex w-full items-center justify-between rounded-lg border border-zinc-700 bg-zinc-900/50 px-3 py-2 text-left text-sm"
          >
            <span className="text-zinc-400">Before:</span>
            <span className="flex items-center gap-1 text-white">
              {formatSessionLabel(beforeSession, beforeIdx)}
              <ChevronDown className="h-4 w-4 text-zinc-500" />
            </span>
          </button>
          {showBeforeSelect && (
            <div className="absolute left-0 right-0 top-full z-10 mt-1 max-h-48 overflow-y-auto rounded-lg border border-zinc-700 bg-zinc-900 shadow-lg">
              {sessions.map((session, idx) => {
                const hasPhoto = hasViewPhoto(session, view);
                const isDisabled = idx >= afterIdx || !hasPhoto;
                return (
                  <button
                    key={session.id}
                    disabled={isDisabled}
                    onClick={() => {
                      setBeforeIdx(idx);
                      setShowBeforeSelect(false);
                    }}
                    className={`w-full px-3 py-2 text-left text-sm ${
                      isDisabled
                        ? 'cursor-not-allowed text-zinc-600'
                        : idx === beforeIdx
                        ? 'bg-sky-900/30 text-sky-400'
                        : 'text-zinc-300 hover:bg-zinc-800'
                    }`}
                  >
                    {formatSessionLabel(session, idx)}
                    {!hasPhoto && (
                      <span className="ml-2 text-xs text-zinc-600">
                        (no {view} photo)
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* After Selector */}
        <div className="relative flex-1">
          <button
            onClick={() => {
              setShowAfterSelect(!showAfterSelect);
              setShowBeforeSelect(false);
            }}
            className="flex w-full items-center justify-between rounded-lg border border-zinc-700 bg-zinc-900/50 px-3 py-2 text-left text-sm"
          >
            <span className="text-zinc-400">After:</span>
            <span className="flex items-center gap-1 text-white">
              {formatSessionLabel(afterSession, afterIdx)}
              <ChevronDown className="h-4 w-4 text-zinc-500" />
            </span>
          </button>
          {showAfterSelect && (
            <div className="absolute left-0 right-0 top-full z-10 mt-1 max-h-48 overflow-y-auto rounded-lg border border-zinc-700 bg-zinc-900 shadow-lg">
              {sessions.map((session, idx) => {
                const hasPhoto = hasViewPhoto(session, view);
                const isDisabled = idx <= beforeIdx || !hasPhoto;
                return (
                  <button
                    key={session.id}
                    disabled={isDisabled}
                    onClick={() => {
                      setAfterIdx(idx);
                      setShowAfterSelect(false);
                    }}
                    className={`w-full px-3 py-2 text-left text-sm ${
                      isDisabled
                        ? 'cursor-not-allowed text-zinc-600'
                        : idx === afterIdx
                        ? 'bg-sky-900/30 text-sky-400'
                        : 'text-zinc-300 hover:bg-zinc-800'
                    }`}
                  >
                    {formatSessionLabel(session, idx)}
                    {!hasPhoto && (
                      <span className="ml-2 text-xs text-zinc-600">
                        (no {view} photo)
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Comparison Slider */}
      {canCompare ? (
        <>
          <div
            ref={containerRef}
            className="relative aspect-[3/4] cursor-ew-resize select-none overflow-hidden rounded-lg"
            onMouseDown={handleMouseDown}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onMouseMove={handleMouseMove}
            onTouchMove={handleTouchMove}
          >
            {/* After Image (full width, bottom layer) */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={afterUrl}
              alt="After"
              className="absolute inset-0 h-full w-full object-cover"
              draggable={false}
            />

            {/* Before Image (clipped by slider position) */}
            <div
              className="absolute inset-0 overflow-hidden"
              style={{ width: `${sliderPosition}%` }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={beforeUrl}
                alt="Before"
                className="h-full object-cover"
                style={{ width: containerRef.current?.offsetWidth || '100%' }}
                draggable={false}
              />
            </div>

            {/* Slider Line */}
            <div
              className="absolute bottom-0 top-0 w-1 bg-white shadow-lg"
              style={{ left: `${sliderPosition}%`, transform: 'translateX(-50%)' }}
            >
              <div className="absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-zinc-900/80 shadow-lg">
                <div className="flex gap-0.5">
                  <div className="h-4 w-0.5 rounded-full bg-white" />
                  <div className="h-4 w-0.5 rounded-full bg-white" />
                </div>
              </div>
            </div>

            {/* Labels with optional weight */}
            <div className="absolute bottom-3 left-3 rounded-lg bg-zinc-900/90 px-2.5 py-1.5 text-xs font-medium text-white">
              <div>Week {beforeIdx + 1}</div>
              {measurementsByWeek?.[beforeIdx]?.weight && (
                <div className="text-zinc-400 text-[10px]">
                  {measurementsByWeek[beforeIdx].weight} lbs
                </div>
              )}
            </div>
            <div className="absolute bottom-3 right-3 rounded-lg bg-zinc-900/90 px-2.5 py-1.5 text-xs font-medium text-white">
              <div>Week {afterIdx + 1}</div>
              {measurementsByWeek?.[afterIdx]?.weight && (
                <div className="text-zinc-400 text-[10px]">
                  {measurementsByWeek[afterIdx].weight} lbs
                </div>
              )}
            </div>
          </div>

          <p className="text-center text-xs text-zinc-500">
            Drag the slider to compare your progress
          </p>
        </>
      ) : (
        <div className="rounded-lg border border-yellow-800/50 bg-yellow-900/10 p-4 text-center">
          <p className="text-sm text-yellow-400">
            {!beforeUrl && !afterUrl
              ? `No ${view} photos for selected weeks`
              : !beforeUrl
              ? `No ${view} photo for Week ${beforeIdx + 1}`
              : `No ${view} photo for Week ${afterIdx + 1}`}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Select different weeks or switch view
          </p>
        </div>
      )}
    </div>
  );
}
