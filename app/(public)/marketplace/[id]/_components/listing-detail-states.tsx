import Link from 'next/link'
import { ArrowLeftIcon } from '@phosphor-icons/react/ssr'

import { EmptyState } from '@/components/patterns'
import { Button } from '@/components/ui/button'
import { Skeleton, SkeletonText } from '@/components/ui/skeleton'

/** Frame shared by the detail page and its loading / not-found states. */
export function DetailFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <Link
        href="/marketplace"
        className="-ml-1 inline-flex min-h-11 w-fit items-center gap-1.5 rounded-sm px-1 font-display text-sm font-semibold text-text-secondary transition-colors hover:text-text-primary focus-visible:outline-2 focus-visible:outline-brand-primary"
      >
        <ArrowLeftIcon size={16} aria-hidden />
        All listings
      </Link>
      <div className="mt-3">{children}</div>
    </div>
  )
}

export function ListingDetailSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading listing"
      className="grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]"
    >
      <div className="flex flex-col gap-3">
        <Skeleton className="aspect-[4/3] rounded-lg" />
        <div className="flex gap-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="size-16" />
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-5">
        <Skeleton className="h-3 w-20 rounded-[6px]" />
        <Skeleton className="h-8 w-4/5 rounded-[8px]" />
        <Skeleton className="h-10 w-40 rounded-[8px]" />
        <SkeletonText lines={1} />
        <Skeleton className="h-12 w-full rounded-md" />
        <Skeleton className="h-12 w-full rounded-md" />
      </div>
    </div>
  )
}

/** Not public, removed, or a guessed id. One scene object (01 §5.2: not-found = compass). */
export function ListingNotFound({ signedIn }: { signedIn: boolean }) {
  return (
    <EmptyState
      art="compass"
      title="This listing isn't available"
      description={
        signedIn
          ? 'It may have been sold or removed, or it is only visible to members of a club you are not in.'
          : 'It may have been sold or removed, or it is only visible to club members. Sign in if you are a member.'
      }
      action={
        <Button asChild size="sm" className="min-w-[140px] rounded-full">
          <Link href="/marketplace">Browse listings</Link>
        </Button>
      }
      className="py-12"
    />
  )
}
