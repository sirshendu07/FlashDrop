export function Skeleton({ className = "" }) {
  return <div className={`skeleton-shimmer rounded-xl ${className}`} />;
}

export function ProductCardSkeleton() {
  return (
    <div className="obsidian-card rounded-2xl p-3 space-y-3">
      <Skeleton className="aspect-square w-full rounded-xl" />
      <Skeleton className="h-3 w-1/3" />
      <Skeleton className="h-4 w-4/5" />
      <div className="flex items-center justify-between pt-1">
        <Skeleton className="h-5 w-1/3" />
        <Skeleton className="h-8 w-8 rounded-lg" />
      </div>
    </div>
  );
}

export function OrderCardSkeleton() {
  return (
    <div className="obsidian-card rounded-2xl p-5 space-y-4">
      <div className="flex justify-between">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-6 w-20 rounded-full" />
      </div>
      <Skeleton className="h-14 w-full" />
      <div className="flex justify-between">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-5 w-24" />
      </div>
    </div>
  );
}
