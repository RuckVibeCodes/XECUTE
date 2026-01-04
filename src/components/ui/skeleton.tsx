import { cn } from '@/lib/utils';

function Skeleton({
  className,
  shimmer = false,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { shimmer?: boolean }) {
  return (
    <div
      className={cn(
        'rounded-md',
        shimmer ? 'skeleton-shimmer' : 'animate-pulse bg-zinc-800',
        className
      )}
      {...props}
    />
  );
}

export { Skeleton };
