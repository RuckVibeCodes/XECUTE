'use client';

import { TrendingUp } from 'lucide-react';

interface WeeklySummaryProps {
  summary: string;
}

export function WeeklySummary({ summary }: WeeklySummaryProps) {
  return (
    <div className="rounded-xl border border-sky-500/30 bg-gradient-to-r from-sky-500/5 to-cyan-500/5 p-4">
      <div className="flex items-center gap-2 text-sky-400 mb-3">
        <TrendingUp className="h-4 w-4" />
        <span className="text-sm font-medium">Weekly Summary</span>
      </div>
      <div className="text-sm text-zinc-300 leading-relaxed whitespace-pre-line">
        {summary}
      </div>
    </div>
  );
}
