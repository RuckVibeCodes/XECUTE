import { cn } from '@/lib/utils';

interface DailyScoreProps {
  score: number;
}

export function DailyScore({ score }: DailyScoreProps) {
  const getScoreColor = (score: number) => {
    // Steel blue for high scores, slate for medium, red for low
    if (score >= 80) return 'text-sky-400';
    if (score >= 60) return 'text-slate-300';
    return 'text-red-400';
  };

  return (
    <div className="flex flex-col items-center">
      <span
        className={cn(
          'text-5xl font-bold tracking-tight transition-all duration-300',
          getScoreColor(score),
          score >= 80 && 'glow-accent-strong'
        )}
      >
        {score}
      </span>
      <span className="text-sm text-zinc-500">/100</span>
    </div>
  );
}
