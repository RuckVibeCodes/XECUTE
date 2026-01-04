'use client';

import { useState, useEffect } from 'react';
import { Check, Camera, Lock } from 'lucide-react';
import { PhotoSessionWithPhotos } from '@/lib/types';
import { createBrowserClient } from '@/lib/db/supabase';

interface PhotoTimelineProps {
  sessions: PhotoSessionWithPhotos[];
  schedule: { weekNumber: number; date: string; hasPhotos: boolean }[];
  currentWeek: number;
}

export function PhotoTimeline({
  sessions,
  schedule,
  currentWeek,
}: PhotoTimelineProps) {
  const [selectedWeek, setSelectedWeek] = useState<number | null>(null);
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({});

  // Get photo URLs
  useEffect(() => {
    async function loadPhotoUrls() {
      const supabase = createBrowserClient();
      const urls: Record<string, string> = {};

      for (const session of sessions) {
        for (const photo of session.photos) {
          const { data } = supabase.storage
            .from('progress-photos')
            .getPublicUrl(photo.storage_path);
          if (data?.publicUrl) {
            urls[photo.id] = data.publicUrl;
          }
        }
      }

      setPhotoUrls(urls);
    }

    loadPhotoUrls();
  }, [sessions]);

  const getSessionForWeek = (weekNumber: number) => {
    const weekSchedule = schedule.find(s => s.weekNumber === weekNumber);
    if (!weekSchedule) return null;
    return sessions.find(s => s.session_date === weekSchedule.date);
  };

  const selectedSession = selectedWeek ? getSessionForWeek(selectedWeek) : null;

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-medium uppercase tracking-wide text-zinc-500">
        Timeline
      </h3>

      {/* Week Grid */}
      <div className="grid grid-cols-6 gap-2">
        {schedule.map(({ weekNumber, hasPhotos }) => {
          const isPast = weekNumber < currentWeek;
          const isCurrent = weekNumber === currentWeek;
          const isFuture = weekNumber > currentWeek;
          const isSelected = selectedWeek === weekNumber;

          return (
            <button
              key={weekNumber}
              onClick={() => setSelectedWeek(isSelected ? null : weekNumber)}
              disabled={isFuture}
              className={`flex aspect-square flex-col items-center justify-center rounded-lg border transition-all ${
                isSelected
                  ? 'border-sky-500 bg-sky-900/30 ring-2 ring-sky-500/50'
                  : hasPhotos
                  ? 'border-sky-800/50 bg-sky-900/20 hover:border-sky-600'
                  : isCurrent
                  ? 'border-zinc-600 bg-zinc-800 hover:border-zinc-500'
                  : isPast
                  ? 'border-red-900/50 bg-red-900/10'
                  : 'border-zinc-800 bg-zinc-900/30 opacity-50'
              }`}
            >
              {hasPhotos ? (
                <Check className="h-4 w-4 text-sky-400" />
              ) : isFuture ? (
                <Lock className="h-4 w-4 text-zinc-600" />
              ) : (
                <Camera className="h-4 w-4 text-zinc-500" />
              )}
              <span
                className={`mt-1 text-xs ${
                  hasPhotos ? 'text-sky-400' : isCurrent ? 'text-white' : 'text-zinc-500'
                }`}
              >
                W{weekNumber}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected Week Photos */}
      {selectedSession && (
        <div className="space-y-2 rounded-lg border border-zinc-800 bg-zinc-900/30 p-3">
          <p className="text-sm font-medium text-white">
            Week {selectedWeek} Photos
          </p>
          <div className="grid grid-cols-3 gap-2">
            {['front', 'side', 'back'].map(view => {
              const photo = selectedSession.photos.find(p => p.view === view);
              const url = photo ? photoUrls[photo.id] : null;

              return (
                <div
                  key={view}
                  className="aspect-[3/4] overflow-hidden rounded-lg bg-zinc-800"
                >
                  {url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={url}
                      alt={`${view} view`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <span className="text-xs text-zinc-600">No photo</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="flex justify-between text-xs text-zinc-500">
        <span>
          {sessions.length} of {schedule.length} weeks documented
        </span>
        <span>
          {sessions.reduce((acc, s) => acc + s.photos.length, 0)} photos total
        </span>
      </div>
    </div>
  );
}
