'use client';

import Link from 'next/link';
import { cn } from '@/lib/utils';

interface DateSwitcherProps {
  isToday: boolean;
}

export function DateSwitcher({ isToday }: DateSwitcherProps) {
  return (
    <div className="flex gap-2">
      <Link
        href="/today"
        className={cn(
          'flex-1 rounded-lg border px-4 py-2 text-center text-sm font-medium transition-colors',
          isToday
            ? 'border-sky-500 bg-sky-500 text-white'
            : 'border-zinc-700 bg-transparent text-zinc-400 hover:border-zinc-500'
        )}
      >
        Today
      </Link>
      <Link
        href="/today?date=yesterday"
        className={cn(
          'flex-1 rounded-lg border px-4 py-2 text-center text-sm font-medium transition-colors',
          !isToday
            ? 'border-sky-500 bg-sky-500 text-white'
            : 'border-zinc-700 bg-transparent text-zinc-400 hover:border-zinc-500'
        )}
      >
        Yesterday
      </Link>
    </div>
  );
}
