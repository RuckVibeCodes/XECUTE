import { Skeleton } from '@/components/ui/skeleton';

export default function TodayLoading() {
  return (
    <>
      {/* Header skeleton */}
      <header className="sticky top-0 z-40 border-b border-zinc-800 bg-black/95">
        <div className="mx-auto flex h-14 max-w-md items-center justify-between px-4">
          <Skeleton className="h-10 w-32" />
          <div className="flex items-center gap-4">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-8 w-8 rounded-full" />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-md space-y-6 p-4">
        {/* Date switcher skeleton */}
        <div className="flex justify-center gap-2">
          <Skeleton className="h-9 w-24" />
          <Skeleton className="h-9 w-24" />
        </div>

        {/* Coaching message skeleton */}
        <Skeleton className="h-24 w-full rounded-lg" />

        {/* BNN list skeleton */}
        <div className="space-y-2">
          <Skeleton className="h-4 w-40" />
          <div className="space-y-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-14 w-full rounded-lg" />
            ))}
          </div>
        </div>

        {/* Score and trend skeleton */}
        <div className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-900/30 p-4">
          <Skeleton className="h-16 w-20" />
          <Skeleton className="h-12 w-32" />
        </div>

        {/* Note skeleton */}
        <Skeleton className="h-12 w-full rounded-lg" />
      </main>
    </>
  );
}
