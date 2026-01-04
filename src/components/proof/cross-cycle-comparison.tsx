'use client';

import { useState, useEffect, useRef } from 'react';
import { createBrowserClient } from '@/lib/db/supabase';
import { format } from 'date-fns';
import { ChevronDown, Sparkles } from 'lucide-react';
import { PhotoSessionWithCycle, ProgramCycleInfo } from '@/lib/actions/photos';

interface CrossCycleComparisonProps {
  sessions: PhotoSessionWithCycle[];
  cycles: ProgramCycleInfo[];
}

type CompareView = 'front' | 'side';

export function CrossCycleComparison({ sessions, cycles }: CrossCycleComparisonProps) {
  const [sliderPosition, setSliderPosition] = useState(50);
  const [view, setView] = useState<CompareView>('front');
  const [beforeUrl, setBeforeUrl] = useState<string | null>(null);
  const [afterUrl, setAfterUrl] = useState<string | null>(null);

  // Cycle and session selection
  const [beforeCycleIdx, setBeforeCycleIdx] = useState(0);
  const [afterCycleIdx, setAfterCycleIdx] = useState(cycles.length - 1);
  const [beforeSessionIdx, setBeforeSessionIdx] = useState(0);
  const [afterSessionIdx, setAfterSessionIdx] = useState(0);

  const [showBeforeCycleSelect, setShowBeforeCycleSelect] = useState(false);
  const [showAfterCycleSelect, setShowAfterCycleSelect] = useState(false);
  const [showBeforeSessionSelect, setShowBeforeSessionSelect] = useState(false);
  const [showAfterSessionSelect, setShowAfterSessionSelect] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);

  // Get sessions for each selected cycle
  const beforeCycle = cycles[beforeCycleIdx];
  const afterCycle = cycles[afterCycleIdx];

  const beforeCycleSessions = sessions.filter(s => s.programCycle === beforeCycle?.cycleNumber);
  const afterCycleSessions = sessions.filter(s => s.programCycle === afterCycle?.cycleNumber);

  const beforeSession = beforeCycleSessions[beforeSessionIdx];
  const afterSession = afterCycleSessions[afterSessionIdx];

  const hasViewPhoto = (session: PhotoSessionWithCycle | undefined, v: CompareView) =>
    session?.photos.some(p => p.view === v) ?? false;

  // Reset session index when cycle changes
  useEffect(() => {
    setBeforeSessionIdx(0);
  }, [beforeCycleIdx]);

  useEffect(() => {
    if (afterCycleSessions.length > 0) {
      setAfterSessionIdx(afterCycleSessions.length - 1);
    } else {
      setAfterSessionIdx(0);
    }
  }, [afterCycleIdx, afterCycleSessions.length]);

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

  const formatSessionLabel = (session: PhotoSessionWithCycle) => {
    const date = format(new Date(session.session_date), 'MMM d');
    return date;
  };

  // Total Transformation shortcut
  const handleTotalTransformation = () => {
    // Set to first session of first cycle vs last session of last cycle
    setBeforeCycleIdx(0);
    setAfterCycleIdx(cycles.length - 1);
    setBeforeSessionIdx(0);
    // After session index will be set by the effect
  };

  // Check if we're showing total transformation
  const isTotalTransformation =
    beforeCycleIdx === 0 &&
    afterCycleIdx === cycles.length - 1 &&
    beforeSessionIdx === 0 &&
    afterSessionIdx === afterCycleSessions.length - 1;

  const canCompare = beforeUrl && afterUrl;

  const closeAllDropdowns = () => {
    setShowBeforeCycleSelect(false);
    setShowAfterCycleSelect(false);
    setShowBeforeSessionSelect(false);
    setShowAfterSessionSelect(false);
  };

  if (sessions.length < 2) {
    return (
      <div className="rounded-lg border border-zinc-800 bg-zinc-900/30 p-6 text-center">
        <p className="text-sm text-zinc-400">
          Not enough photos across cycles to compare.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Total Transformation Button */}
      {cycles.length > 1 && (
        <button
          onClick={handleTotalTransformation}
          className={`flex w-full items-center justify-center gap-2 rounded-lg border px-4 py-3 text-sm font-medium transition-all ${
            isTotalTransformation
              ? 'border-sky-500 bg-sky-900/20 text-sky-400'
              : 'border-zinc-700 bg-zinc-900/30 text-zinc-300 hover:border-zinc-600 hover:bg-zinc-900/50'
          }`}
        >
          <Sparkles className="h-4 w-4" />
          Total Transformation
        </button>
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

      {/* Cycle & Session Selectors */}
      <div className="grid grid-cols-2 gap-2">
        {/* Before Cycle */}
        <div className="relative">
          <button
            onClick={() => {
              closeAllDropdowns();
              setShowBeforeCycleSelect(!showBeforeCycleSelect);
            }}
            className="flex w-full items-center justify-between rounded-lg border border-zinc-700 bg-zinc-900/50 px-3 py-2 text-left text-xs"
          >
            <span className="text-zinc-400">Cycle:</span>
            <span className="flex items-center gap-1 text-white">
              {beforeCycle?.cycleNumber}
              <ChevronDown className="h-3 w-3 text-zinc-500" />
            </span>
          </button>
          {showBeforeCycleSelect && (
            <div className="absolute left-0 right-0 top-full z-10 mt-1 max-h-32 overflow-y-auto rounded-lg border border-zinc-700 bg-zinc-900 shadow-lg">
              {cycles.map((cycle, idx) => (
                <button
                  key={cycle.id}
                  onClick={() => {
                    setBeforeCycleIdx(idx);
                    setShowBeforeCycleSelect(false);
                  }}
                  className={`w-full px-3 py-2 text-left text-xs ${
                    idx === beforeCycleIdx
                      ? 'bg-sky-900/30 text-sky-400'
                      : 'text-zinc-300 hover:bg-zinc-800'
                  }`}
                >
                  Cycle {cycle.cycleNumber}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* After Cycle */}
        <div className="relative">
          <button
            onClick={() => {
              closeAllDropdowns();
              setShowAfterCycleSelect(!showAfterCycleSelect);
            }}
            className="flex w-full items-center justify-between rounded-lg border border-zinc-700 bg-zinc-900/50 px-3 py-2 text-left text-xs"
          >
            <span className="text-zinc-400">Cycle:</span>
            <span className="flex items-center gap-1 text-white">
              {afterCycle?.cycleNumber}
              <ChevronDown className="h-3 w-3 text-zinc-500" />
            </span>
          </button>
          {showAfterCycleSelect && (
            <div className="absolute left-0 right-0 top-full z-10 mt-1 max-h-32 overflow-y-auto rounded-lg border border-zinc-700 bg-zinc-900 shadow-lg">
              {cycles.map((cycle, idx) => (
                <button
                  key={cycle.id}
                  onClick={() => {
                    setAfterCycleIdx(idx);
                    setShowAfterCycleSelect(false);
                  }}
                  className={`w-full px-3 py-2 text-left text-xs ${
                    idx === afterCycleIdx
                      ? 'bg-sky-900/30 text-sky-400'
                      : 'text-zinc-300 hover:bg-zinc-800'
                  }`}
                >
                  Cycle {cycle.cycleNumber}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Before Session */}
        <div className="relative">
          <button
            onClick={() => {
              closeAllDropdowns();
              setShowBeforeSessionSelect(!showBeforeSessionSelect);
            }}
            disabled={beforeCycleSessions.length === 0}
            className="flex w-full items-center justify-between rounded-lg border border-zinc-700 bg-zinc-900/50 px-3 py-2 text-left text-xs disabled:opacity-50"
          >
            <span className="text-zinc-400">Date:</span>
            <span className="flex items-center gap-1 text-white">
              {beforeSession ? formatSessionLabel(beforeSession) : 'No photos'}
              {beforeCycleSessions.length > 0 && <ChevronDown className="h-3 w-3 text-zinc-500" />}
            </span>
          </button>
          {showBeforeSessionSelect && beforeCycleSessions.length > 0 && (
            <div className="absolute left-0 right-0 top-full z-10 mt-1 max-h-32 overflow-y-auto rounded-lg border border-zinc-700 bg-zinc-900 shadow-lg">
              {beforeCycleSessions.map((session, idx) => {
                const hasPhoto = hasViewPhoto(session, view);
                return (
                  <button
                    key={session.id}
                    disabled={!hasPhoto}
                    onClick={() => {
                      setBeforeSessionIdx(idx);
                      setShowBeforeSessionSelect(false);
                    }}
                    className={`w-full px-3 py-2 text-left text-xs ${
                      !hasPhoto
                        ? 'cursor-not-allowed text-zinc-600'
                        : idx === beforeSessionIdx
                        ? 'bg-sky-900/30 text-sky-400'
                        : 'text-zinc-300 hover:bg-zinc-800'
                    }`}
                  >
                    {formatSessionLabel(session)}
                    {!hasPhoto && <span className="ml-1 text-zinc-600">(no {view})</span>}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* After Session */}
        <div className="relative">
          <button
            onClick={() => {
              closeAllDropdowns();
              setShowAfterSessionSelect(!showAfterSessionSelect);
            }}
            disabled={afterCycleSessions.length === 0}
            className="flex w-full items-center justify-between rounded-lg border border-zinc-700 bg-zinc-900/50 px-3 py-2 text-left text-xs disabled:opacity-50"
          >
            <span className="text-zinc-400">Date:</span>
            <span className="flex items-center gap-1 text-white">
              {afterSession ? formatSessionLabel(afterSession) : 'No photos'}
              {afterCycleSessions.length > 0 && <ChevronDown className="h-3 w-3 text-zinc-500" />}
            </span>
          </button>
          {showAfterSessionSelect && afterCycleSessions.length > 0 && (
            <div className="absolute left-0 right-0 top-full z-10 mt-1 max-h-32 overflow-y-auto rounded-lg border border-zinc-700 bg-zinc-900 shadow-lg">
              {afterCycleSessions.map((session, idx) => {
                const hasPhoto = hasViewPhoto(session, view);
                return (
                  <button
                    key={session.id}
                    disabled={!hasPhoto}
                    onClick={() => {
                      setAfterSessionIdx(idx);
                      setShowAfterSessionSelect(false);
                    }}
                    className={`w-full px-3 py-2 text-left text-xs ${
                      !hasPhoto
                        ? 'cursor-not-allowed text-zinc-600'
                        : idx === afterSessionIdx
                        ? 'bg-sky-900/30 text-sky-400'
                        : 'text-zinc-300 hover:bg-zinc-800'
                    }`}
                  >
                    {formatSessionLabel(session)}
                    {!hasPhoto && <span className="ml-1 text-zinc-600">(no {view})</span>}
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

            {/* Labels */}
            <div className="absolute bottom-3 left-3 rounded-full bg-zinc-900/80 px-2 py-1 text-xs font-medium text-white">
              C{beforeCycle?.cycleNumber}
            </div>
            <div className="absolute bottom-3 right-3 rounded-full bg-zinc-900/80 px-2 py-1 text-xs font-medium text-white">
              C{afterCycle?.cycleNumber}
            </div>
          </div>

          <p className="text-center text-xs text-zinc-500">
            Drag the slider to compare across cycles
          </p>
        </>
      ) : (
        <div className="rounded-lg border border-yellow-800/50 bg-yellow-900/10 p-4 text-center">
          <p className="text-sm text-yellow-400">
            {!beforeSession || !afterSession
              ? 'Select cycles with photos to compare'
              : !beforeUrl && !afterUrl
              ? `No ${view} photos for selected sessions`
              : !beforeUrl
              ? `No ${view} photo for Cycle ${beforeCycle?.cycleNumber}`
              : `No ${view} photo for Cycle ${afterCycle?.cycleNumber}`}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Select different sessions or switch view
          </p>
        </div>
      )}
    </div>
  );
}
