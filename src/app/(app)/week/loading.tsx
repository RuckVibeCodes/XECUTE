import { Skeleton } from '@/components/ui/skeleton';

export default function WeekLoading() {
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
        {/* Title skeleton */}
        <div className="text-center space-y-2">
          <Skeleton className="h-7 w-48 mx-auto" />
          <Skeleton className="h-4 w-36 mx-auto" />
        </div>

        {/* Stats grid skeleton */}
        <div className="grid grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-24 w-full rounded-lg" />
          ))}
        </div>

        {/* Insights skeleton */}
        <div className="space-y-2">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-20 w-full rounded-lg" />
          <Skeleton className="h-16 w-full rounded-lg" />
        </div>

        {/* Days completed skeleton */}
        <Skeleton className="h-4 w-32 mx-auto" />
      </main>
    </>
  );
}
