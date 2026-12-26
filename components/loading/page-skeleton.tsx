import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

/**
 * Route-level fallback used by `loading.tsx` (01 §4.8): shaped like a console page (header,
 * then card rows), never a spinner, so the layout does not jump when content arrives.
 */
export function PageSkeleton({
  rows = 4,
  className,
}: {
  rows?: number
  className?: string
}) {
  return (
    <div
      className={cn('mx-auto max-w-6xl space-y-5 px-4 py-6 md:px-6 lg:px-8', className)}
      role="status"
      aria-label="Loading"
    >
      <div className="space-y-2 pb-1">
        <Skeleton className="h-9 w-56 rounded-[8px]" />
        <Skeleton className="h-4 w-80 max-w-full rounded-[6px]" />
      </div>

      <div className="space-y-3">
        {Array.from({ length: rows }, (_, i) => (
          <div
            key={i}
            className="space-y-3 rounded-lg border border-border bg-surface p-4"
          >
            <div className="flex items-center gap-3">
              <Skeleton className="size-10 shrink-0 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-40 rounded-[8px]" />
                <Skeleton className="h-3 w-24 rounded-[6px]" />
              </div>
            </div>
            <Skeleton className="h-3 w-full rounded-[6px]" />
            <Skeleton className="h-3 w-4/5 rounded-[6px]" />
          </div>
        ))}
      </div>

      <span className="sr-only">Loading…</span>
    </div>
  )
}

/** Table-shaped fallback for list pages (admin, brand). */
export function TablePageSkeleton({
  rows = 8,
  className,
}: {
  rows?: number
  className?: string
}) {
  return (
    <div
      className={cn('mx-auto max-w-6xl space-y-5 px-4 py-6 md:px-6 lg:px-8', className)}
      role="status"
      aria-label="Loading"
    >
      <Skeleton className="h-9 w-56 rounded-[8px]" />
      <div className="flex gap-2">
        <Skeleton className="h-12 w-full max-w-sm" />
        <Skeleton className="h-12 w-32" />
      </div>
      <div className="overflow-hidden rounded-lg border border-border bg-surface">
        <div className="h-11 border-b border-border" />
        {Array.from({ length: rows }, (_, i) => (
          <div
            key={i}
            className="flex h-12 items-center gap-6 border-b border-hairline px-3 last:border-0"
          >
            <Skeleton className="h-4 w-40 rounded-[8px]" />
            <Skeleton className="h-4 w-24 rounded-[8px]" />
            <Skeleton className="ml-auto h-4 w-16 rounded-[8px]" />
          </div>
        ))}
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  )
}
