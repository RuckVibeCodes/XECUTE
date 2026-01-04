'use client';

import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import type { CheckinResponse } from '@/lib/api/coach-x';

interface RecentCheckinsProps {
  checkins: Array<{
    date: string;
    type: string;
    response?: CheckinResponse;
    notes?: string;
    coachResponse?: string;
  }>;
}

const RESPONSE_STYLES: Record<string, { bg: string; text: string; label: string }> = {
  great: { bg: 'bg-emerald-500/20', text: 'text-emerald-400', label: 'Great' },
  okay: { bg: 'bg-amber-500/20', text: 'text-amber-400', label: 'Okay' },
  struggled: { bg: 'bg-red-500/20', text: 'text-red-400', label: 'Struggled' },
  skipped: { bg: 'bg-zinc-500/20', text: 'text-zinc-400', label: 'Skipped' },
};

export function RecentCheckins({ checkins }: RecentCheckinsProps) {
  // Filter to evening check-ins only and group by date
  const eveningCheckins = checkins
    .filter((c) => c.type === 'daily_evening' && c.response)
    .slice(0, 7);

  if (eveningCheckins.length === 0) {
    return (
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6 text-center">
        <p className="text-sm text-zinc-500">No check-ins yet</p>
        <p className="mt-1 text-xs text-zinc-600">
          Start checking in each evening to track your progress
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {eveningCheckins.map((checkin) => {
        const style = RESPONSE_STYLES[checkin.response || 'skipped'];
        const dateObj = parseISO(checkin.date);

        return (
          <div
            key={`${checkin.date}-${checkin.type}`}
            className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  className={cn(
                    'flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold',
                    style.bg,
                    style.text
                  )}
                >
                  {format(dateObj, 'd')}
                </div>
                <div>
                  <p className="text-sm font-medium text-white">
                    {format(dateObj, 'EEEE')}
                  </p>
                  <p className="text-xs text-zinc-500">
                    {format(dateObj, 'MMM d')}
                  </p>
                </div>
              </div>
              <span
                className={cn(
                  'rounded-full px-2.5 py-0.5 text-xs font-medium',
                  style.bg,
                  style.text
                )}
              >
                {style.label}
              </span>
            </div>

            {checkin.notes && (
              <p className="mt-2 text-xs text-zinc-500 italic">&ldquo;{checkin.notes}&rdquo;</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
