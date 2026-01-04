import { Skeleton } from '@/components/ui/skeleton';

export default function ProgramLoading() {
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
          <Skeleton className="h-7 w-40 mx-auto" />
          <Skeleton className="h-4 w-64 mx-auto" />
        </div>

        {/* Macros skeleton */}
        <div className="space-y-2">
          <Skeleton className="h-4 w-20" />
          <div className="grid grid-cols-4 gap-2">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-16 w-full rounded-lg" />
            ))}
          </div>
        </div>

        {/* Schedule skeleton */}
        <div className="space-y-2">
          <Skeleton className="h-4 w-20" />
          <div className="space-y-2">
            {[1, 2, 3, 4, 5, 6, 7].map((i) => (
              <Skeleton key={i} className="h-12 w-full rounded-lg" />
            ))}
          </div>
        </div>

        {/* Rules skeleton */}
        <div className="space-y-2">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-32 w-full rounded-lg" />
        </div>
      </main>
    </>
  );
}
