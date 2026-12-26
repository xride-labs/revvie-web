import { Skeleton, SkeletonText } from '@/components/ui/skeleton'

import { BrowseFrame } from './_components/browse-header'

/** Shaped like the browse page: header, toolbar, category row, card grid. */
export default function MarketplaceLoading() {
  return (
    <BrowseFrame>
      <div role="status" aria-label="Loading listings" className="flex flex-col">
        <div className="flex flex-col gap-2 pb-5">
          <Skeleton className="h-4 w-24 rounded-[6px]" />
          <Skeleton className="h-9 w-72 max-w-full rounded-[8px]" />
          <Skeleton className="h-4 w-[28rem] max-w-full rounded-[6px]" />
        </div>
        <div className="flex flex-col gap-3 pb-3 md:flex-row">
          <Skeleton className="h-12 w-full md:max-w-sm" />
          <Skeleton className="h-12 w-40" />
          <Skeleton className="h-12 w-36" />
          <Skeleton className="h-12 w-48" />
        </div>
        <div className="flex gap-2 py-1">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-9 w-24 rounded-full" />
          ))}
        </div>
        <Skeleton className="mt-6 h-4 w-28 rounded-[6px]" />
        <ul className="mt-4 grid grid-cols-1 gap-4 min-[440px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <li key={i} className="overflow-hidden rounded-lg border border-border bg-surface">
              <Skeleton className="aspect-[4/3] rounded-none" />
              <div className="flex flex-col gap-2 p-4">
                <Skeleton className="h-5 w-24 rounded-[8px]" />
                <SkeletonText lines={2} />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </BrowseFrame>
  )
}
