'use client';

import { useState, useEffect, useRef } from 'react';
import { PhotoSessionWithPhotos } from '@/lib/types';
import { createBrowserClient } from '@/lib/db/supabase';
import { format } from 'date-fns';

interface BeforeAfterSliderProps {
  beforeSession: PhotoSessionWithPhotos;
  afterSession: PhotoSessionWithPhotos;
}

export function BeforeAfterSlider({
  beforeSession,
  afterSession,
}: BeforeAfterSliderProps) {
  const [sliderPosition, setSliderPosition] = useState(50);
  const [beforeUrl, setBeforeUrl] = useState<string | null>(null);
  const [afterUrl, setAfterUrl] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);

  // Load photo URLs
  useEffect(() => {
    const supabase = createBrowserClient();

    const beforePhoto = beforeSession.photos.find(p => p.view === 'front');
    const afterPhoto = afterSession.photos.find(p => p.view === 'front');

    if (beforePhoto) {
      const { data } = supabase.storage
        .from('progress-photos')
        .getPublicUrl(beforePhoto.storage_path);
      setBeforeUrl(data?.publicUrl || null);
    }

    if (afterPhoto) {
      const { data } = supabase.storage
        .from('progress-photos')
        .getPublicUrl(afterPhoto.storage_path);
      setAfterUrl(data?.publicUrl || null);
    }
  }, [beforeSession, afterSession]);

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

  if (!beforeUrl || !afterUrl) {
    return null;
  }

  const beforeDate = format(new Date(beforeSession.session_date), 'MMM d');
  const afterDate = format(new Date(afterSession.session_date), 'MMM d');

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-medium uppercase tracking-wide text-zinc-500">
        Before & After
      </h3>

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
          {/* Handle */}
          <div className="absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-zinc-900/80 shadow-lg">
            <div className="flex gap-0.5">
              <div className="h-4 w-0.5 rounded-full bg-white" />
              <div className="h-4 w-0.5 rounded-full bg-white" />
            </div>
          </div>
        </div>

        {/* Labels */}
        <div className="absolute bottom-3 left-3 rounded-full bg-zinc-900/80 px-2 py-1 text-xs font-medium text-white">
          {beforeDate}
        </div>
        <div className="absolute bottom-3 right-3 rounded-full bg-zinc-900/80 px-2 py-1 text-xs font-medium text-white">
          {afterDate}
        </div>
      </div>

      <p className="text-center text-xs text-zinc-500">
        Drag the slider to compare your progress
      </p>
    </div>
  );
}
