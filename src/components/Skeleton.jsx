/** Shared shimmer skeleton primitives for CivicLens loading states. */

export function Skeleton({ className = '', rounded = 'rounded-lg' }) {
  return (
    <div
      className={`animate-shimmer ${rounded} ${className}`}
      aria-hidden="true"
    />
  );
}

export function IssueCardSkeleton() {
  return (
    <div className="cl-panel flex h-full min-h-[320px] flex-col overflow-hidden">
      <Skeleton className="h-[160px] w-full !rounded-none" rounded="rounded-none" />
      <div className="flex flex-1 flex-col gap-2 p-3.5">
        <div className="flex gap-1.5">
          <Skeleton className="h-5 w-16 rounded-full" />
          <Skeleton className="h-5 w-14 rounded-full" />
        </div>
        <Skeleton className="h-4 w-[80%]" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-3 w-3/4" />
        <div className="mt-auto flex items-center justify-between pt-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-3 w-12" />
        </div>
      </div>
    </div>
  );
}

export function IssueCardSkeletonGrid({ count = 6, className = 'grid gap-3 sm:grid-cols-2 xl:grid-cols-3' }) {
  return (
    <div className={className} role="status" aria-label="Loading issues">
      {Array.from({ length: count }, (_, i) => (
        <IssueCardSkeleton key={i} />
      ))}
      <span className="sr-only">Loading issues…</span>
    </div>
  );
}

export function StatCardSkeleton() {
  return (
    <div className="cl-stat">
      <Skeleton className="h-3 w-20" />
      <Skeleton className="mt-2 h-7 w-12" />
    </div>
  );
}

export function IssueDetailSkeleton() {
  return (
    <div className="grid gap-4 lg:grid-cols-5" role="status" aria-label="Loading ticket">
      <div className="space-y-4 lg:col-span-3">
        <div className="cl-panel overflow-hidden">
          <Skeleton className="h-56 w-full !rounded-none sm:h-72" rounded="rounded-none" />
          <div className="space-y-3 p-4 sm:p-5">
            <div className="flex gap-2">
              <Skeleton className="h-5 w-16 rounded-full" />
              <Skeleton className="h-5 w-14 rounded-full" />
            </div>
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-7 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-[85%]" />
            <div className="grid gap-2 sm:grid-cols-2">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-4 w-44" />
              <Skeleton className="h-4 w-32" />
            </div>
            <Skeleton className="mt-2 h-10 w-40" />
          </div>
        </div>
        <div className="cl-panel p-5">
          <Skeleton className="h-5 w-32" />
          <div className="mt-3 space-y-3">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-5/6" />
          </div>
        </div>
      </div>
      <div className="space-y-4 lg:col-span-2">
        <div className="cl-panel overflow-hidden">
          <Skeleton className="h-56 w-full !rounded-none" rounded="rounded-none" />
        </div>
        <div className="cl-panel p-5">
          <Skeleton className="h-5 w-28" />
          <Skeleton className="mt-3 h-4 w-full" />
          <Skeleton className="mt-2 h-4 w-2/3" />
        </div>
      </div>
      <span className="sr-only">Loading ticket…</span>
    </div>
  );
}



/** Content-only admin skeleton (page header/tabs stay visible). */
export function AdminDashboardSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading dashboard">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="cl-panel p-4">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="mt-3 h-8 w-16" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="cl-panel p-5">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="mt-4 h-48 w-full" />
        </div>
        <div className="cl-panel p-5">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="mt-4 h-48 w-full" />
        </div>
      </div>
      <span className="sr-only">Loading dashboard…</span>
    </div>
  );
}

export function NotificationListSkeleton({ count = 4 }) {
  return (
    <div role="status" aria-label="Loading notifications">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="border-b border-mist px-4 py-3">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="mt-2 h-3 w-1/2" />
        </div>
      ))}
      <span className="sr-only">Loading notifications…</span>
    </div>
  );
}


