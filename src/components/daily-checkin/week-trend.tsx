import { DailyCheckin } from '@/lib/types';
import { format, subDays } from 'date-fns';
import { cn } from '@/lib/utils';

interface WeekTrendProps {
  checkins: DailyCheckin[];
  today: string;
}

const DAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function WeekTrend({ checkins, today }: WeekTrendProps) {
  // Build 7-day array ending with today
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = format(subDays(new Date(today), 6 - i), 'yyyy-MM-dd');
    const checkin = checkins.find((c) => c.checkin_date === date);
    return {
      date,
      score: checkin?.daily_score || 0,
      hasData: !!checkin,
    };
  });

  const getBarHeight = (score: number, hasData: boolean) => {
    if (!hasData) return 'h-1';
    if (score <= 20) return 'h-2';
    if (score <= 40) return 'h-4';
    if (score <= 60) return 'h-6';
    if (score <= 80) return 'h-8';
    return 'h-10';
  };

  const getBarColor = (score: number, hasData: boolean) => {
    if (!hasData) return 'bg-zinc-700';
    // Steel blue gradient based on score (no green)
    if (score >= 80) return 'bg-sky-500';      // Bright steel blue for high scores
    if (score >= 60) return 'bg-slate-400';    // Muted slate for medium
    return 'bg-red-400';                        // Red only for low scores
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex items-end gap-1 h-12">
        {days.map((day) => (
          <div
            key={day.date}
            className={cn(
              'w-4 rounded-sm transition-all',
              getBarHeight(day.score, day.hasData),
              getBarColor(day.score, day.hasData)
            )}
            title={`${day.date}: ${day.score}`}
          />
        ))}
      </div>
      <div className="flex gap-1">
        {DAY_LABELS.map((label, i) => (
          <span key={i} className="w-4 text-center text-xs text-zinc-500">
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}
