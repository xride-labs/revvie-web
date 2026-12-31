'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

import { EmptyState, TablePagination } from '@/components/patterns'
import { Button } from '@/components/ui/button'
import type { PublicListing } from '@/features/marketplace/schemas'
import { cn } from '@/lib/utils'

import { areaCookie, widerRadius, type BrowseArea } from '../_lib/area'
import {
  BROWSE_PAGE_SIZE,
  browseHref,
  categoryLabel,
  hasNarrowing,
  type BrowseParams,
} from '../_lib/browse-params'
import { countLabel } from '../_lib/format'
import { areaName } from './area-dialog'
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
  const { area } = params
  // Clearing filters keeps the area: it is where you are, not a filter.
  const unfilteredHref = browseHref({ sort: 'newest', page: 1, area })

  const chooseArea = (next: BrowseArea | null) => {
    const secure = window.location.protocol === 'https:' ? '; Secure' : ''
    document.cookie = `${areaCookie(next)}${secure}`
    startTransition(() => {
      router.push(browseHref(params, { area: next ?? undefined }), { scroll: false })
      // The same URL can now mean another area (it came from the cookie).
      router.refresh()
    })
  }

  return (
    <BrowseFrame>
      <BrowseHeader />
      <BrowseFilters params={params} onNavigate={navigate} onChooseArea={chooseArea} />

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
            <ResultsLink href={unfilteredHref} go={navigate}>
              Clear filters
            </ResultsLink>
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
          area && params.page === 1 ? (
            <EmptyAreaState
              area={area}
              narrowed={narrowed}
              clearHref={unfilteredHref}
              go={navigate}
              onChooseArea={chooseArea}
            />
          ) : narrowed ? (
            <EmptyState
              art="package"
              title="Nothing matches these filters"
              description="Try a broader search, another category or a wider price range."
              action={
                <Button asChild size="sm">
                  <ResultsLink href={unfilteredHref} go={navigate}>
                    Clear filters
                  </ResultsLink>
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
                  <ResultsLink href={browseHref(params, { page: 1 })} go={navigate}>
                    Back to page 1
                  </ResultsLink>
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

/** A link to other results: the current ones stay, dimmed, until the new ones arrive. */
function ResultsLink({
  href,
  go,
  ...props
}: Omit<React.ComponentProps<typeof Link>, 'href'> & {
  href: string
  go: (href: string) => void
}) {
  return (
    <Link
      {...props}
      href={href}
      scroll={false}
      onNavigate={(event) => {
        event.preventDefault()
        go(href)
      }}
    />
  )
}

/** Nothing inside the circle: widen it, or look everywhere. */
function EmptyAreaState({
  area,
  narrowed,
  clearHref,
  go,
  onChooseArea,
}: {
  area: BrowseArea
  narrowed: boolean
  clearHref: string
  go: (href: string) => void
  onChooseArea: (area: BrowseArea | null) => void
}) {
  const wider = widerRadius(area.radiusKm)
  const place = area.label === 'you' ? 'you' : areaName(area)

  return (
    <EmptyState
      art="package"
      title={`Nothing within ${area.radiusKm} km of ${place}`}
      description={
        narrowed ? 'Widen the area or clear your filters.' : 'Widen the area to see more.'
      }
      action={
        <Button
          size="sm"
          onClick={() => onChooseArea(wider ? { ...area, radiusKm: wider } : null)}
        >
          {wider ? `Widen to ${wider} km` : 'Show all India'}
        </Button>
      }
      secondaryAction={
        narrowed ? (
          <Button asChild size="sm" variant="ghost">
            <ResultsLink href={clearHref} go={go}>
              Clear filters
            </ResultsLink>
          </Button>
        ) : wider ? (
          <Button size="sm" variant="ghost" onClick={() => onChooseArea(null)}>
            Show all India
          </Button>
        ) : undefined
      }
      className="py-12"
    />
  )
}
