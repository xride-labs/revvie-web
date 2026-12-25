'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

import { EmptyState, TablePagination } from '@/components/patterns'
import { Button } from '@/components/ui/button'
import type { PublicListing } from '@/features/marketplace/schemas'
import { cn } from '@/lib/utils'

import {
  BROWSE_PAGE_SIZE,
  browseHref,
  categoryLabel,
  hasNarrowing,
  type BrowseParams,
} from '../_lib/browse-params'
import { countLabel } from '../_lib/format'
import { BrowseFilters } from './browse-filters'
import { BrowseFrame, BrowseHeader } from './browse-header'
import { ListingCard } from './listing-card'

/**
 * Public marketplace browse. `listings` and `total` come from the server render of
 * `GET /public/marketplace` for the filters in the URL (`params`). Filter changes navigate;
 * the transition keeps the current results on screen, dimmed, until the new page arrives.
 */
export function MarketplaceBrowser({
  listings,
  total,
  params,
}: {
  listings: PublicListing[]
  total: number
  params: BrowseParams
}) {
  const router = useRouter()
  const [pending, startTransition] = React.useTransition()
  const navigate = React.useCallback(
    (href: string, options?: { replace?: boolean }) =>
      startTransition(() =>
        options?.replace
          ? router.replace(href, { scroll: false })
          : router.push(href, { scroll: false }),
      ),
    [router],
  )
  const narrowed = hasNarrowing(params)
  const category = categoryLabel(params.category)

  return (
    <BrowseFrame>
      <BrowseHeader />
      <BrowseFilters params={params} onNavigate={navigate} />

      <div className="mt-4 flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <p className="type-body-dense text-text-secondary" aria-live="polite">
          {pending ? (
            'Updating results…'
          ) : (
            <>
              <span className="font-display font-semibold text-text-primary tabular-nums">
                {countLabel(total, 'listing')}
              </span>
              {category ? ` in ${category.toLowerCase()}` : ''}
              {params.search ? ` matching “${params.search}”` : ''}
            </>
          )}
        </p>
        {narrowed && (
          <Button asChild variant="ghost" size="sm">
            <Link href="/marketplace" scroll={false}>
              Clear filters
            </Link>
          </Button>
        )}
      </div>

      <section
        aria-label="Listings"
        aria-busy={pending || undefined}
        className={cn(
          'mt-3 transition-opacity duration-150 motion-reduce:transition-none',
          pending && 'opacity-60',
        )}
      >
        {listings.length === 0 ? (
          narrowed ? (
            <EmptyState
              art="package"
              title="Nothing matches these filters"
              description="Try a broader search, another category or a wider price range."
              action={
                <Button asChild size="sm" className="min-w-[140px] rounded-full">
                  <Link href="/marketplace">Clear filters</Link>
                </Button>
              }
              className="py-12"
            />
          ) : params.page > 1 ? (
            <EmptyState
              title="This page is empty"
              description="The listings may have sold since you opened this page."
              action={
                <Button asChild size="sm" variant="secondary">
                  <Link href={browseHref(params, { page: 1 })}>Back to page 1</Link>
                </Button>
              }
              className="py-12"
            />
          ) : (
            <EmptyState
              art="package"
              title="No listings yet"
              description="When riders, clubs and brands list bikes, parts or gear, they show up here."
              className="py-12"
            />
          )
        ) : (
          <ul className="grid grid-cols-1 gap-4 min-[440px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
            {listings.map((listing) => (
              <li key={listing.id} className="min-w-0">
                <ListingCard listing={listing} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {total > BROWSE_PAGE_SIZE && (
        <TablePagination
          className="mt-6 rounded-lg border border-border bg-surface"
          page={params.page}
          pageSize={BROWSE_PAGE_SIZE}
          total={total}
          itemLabel="listings"
          loading={pending}
          onPageChange={(page) =>
            startTransition(() => router.push(browseHref(params, { page })))
          }
        />
      )}
    </BrowseFrame>
  )
}
