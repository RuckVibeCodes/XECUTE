import { Skeleton } from '@/components/ui/skeleton';

export default function ProofLoading() {
  return (
    <div className="min-h-screen bg-black">
      {/* Header Skeleton */}
      <div className="border-b border-zinc-800 bg-black/95 px-4 py-3">
        <div className="mx-auto flex max-w-md items-center justify-between">
          <Skeleton className="h-8 w-24" />
          <Skeleton className="h-6 w-20" />
        </div>
      </div>

      <main className="mx-auto max-w-md space-y-6 p-4">
        {/* Title */}
        <div className="space-y-2">
          <Skeleton className="h-7 w-32" />
          <Skeleton className="h-4 w-48" />
        </div>

        {/* Photo Capture */}
        <div className="space-y-3">
          <Skeleton className="h-4 w-24" />
          <div className="grid grid-cols-3 gap-3">
            <Skeleton className="aspect-[3/4] rounded-lg" />
            <Skeleton className="aspect-[3/4] rounded-lg" />
            <Skeleton className="aspect-[3/4] rounded-lg" />
          </div>
        </div>

        {/* Timeline */}
        <div className="space-y-3">
          <Skeleton className="h-4 w-20" />
          <div className="grid grid-cols-6 gap-2">
            {Array.from({ length: 12 }).map((_, i) => (
              <Skeleton key={i} className="aspect-square rounded-lg" />
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
