'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowSquareOutIcon, PackageIcon, PlusIcon } from '@phosphor-icons/react'

import { Badge, type BadgeTone } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  EmptyState,
  ErrorState,
  PageHeader,
  TablePagination,
} from '@/components/patterns'
import { BrandPage, BrandPageGate, type ActiveBusiness } from '@/components/brand/brand-page'
import { isBusinessOwner } from '@/components/brand/brand-access'
import { formatDate, formatRupees } from '@/components/brand/format'
import { ContentImage } from '@/components/patterns/content-image'
import { useGetBusinessListingsQuery } from '@/features/business/api'

const PAGE_SIZE = 20

const STATUS: Record<string, { label: string; tone: BadgeTone }> = {
  ACTIVE: { label: 'Active', tone: 'live' },
  SOLD: { label: 'Sold', tone: 'neutral' },
  INACTIVE: { label: 'Inactive', tone: 'warning' },
  DRAFT: { label: 'Draft', tone: 'warning' },
}

/**
 * Marketplace listings posted by the business owner (`GET /business/:id/listings`, G-B4).
 * The backend ties listings to the owner's user account, not the business, so listings a
 * team member posts from their own account do not show here.
 */
/** The thumbnail spot of a listing with no photo, or one whose photo no longer loads. */
function NoPhoto() {
  return (
    <span className="flex size-14 shrink-0 items-center justify-center rounded-sm border border-border text-text-muted">
      <PackageIcon size={20} aria-hidden />
    </span>
  )
}

export default function BrandMarketplacePage() {
  return <BrandPageGate>{(active) => <Marketplace {...active} />}</BrandPageGate>
}

function Marketplace({ business, businessId, viewer }: ActiveBusiness) {
  const [page, setPage] = useState(1)
  const listings = useGetBusinessListingsQuery(
    { businessId, page, limit: PAGE_SIZE },
    // Listings are created through the marketplace API, which does not invalidate this cache.
    { refetchOnMountOrArgChange: true },
  )
  const owner = isBusinessOwner(viewer)
  const items = listings.data?.items ?? []
  const total = listings.data?.pagination.total

  return (
    <BrandPage>
      <PageHeader
        title="Marketplace"
        description={`Listings ${business.displayName} has for sale on the Revvie marketplace, posted from the owner's account.`}
        actions={
          owner && (total ?? 0) > 0 ? (
            <Button asChild>
              <Link href="/brand/marketplace/create">
                <PlusIcon size={18} aria-hidden />
                New listing
              </Link>
            </Button>
          ) : undefined
        }
      />

      {listings.isError ? (
        <ErrorState
          variant="panel"
          what="load listings"
          error={listings.error}
          onRetry={listings.refetch}
          retrying={listings.isFetching}
        />
      ) : listings.isLoading || (listings.isFetching && total === 0) ? (
        // A cached "none" can be out of date (a listing just published), so wait for the answer.
        <Card padding="none" aria-hidden>
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="flex gap-3 border-b border-hairline p-4 last:border-b-0">
              <Skeleton className="size-14 shrink-0 rounded-sm" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-1/2 rounded-[8px]" />
                <Skeleton className="h-3 w-1/4 rounded-[6px]" />
              </div>
            </div>
          ))}
        </Card>
      ) : total === 0 ? (
        <EmptyState
          art="package"
          title="No marketplace listings"
          description={
            owner
              ? 'List gear, parts or bikes for riders to buy on the Revvie marketplace.'
              : 'Only listings posted by the business owner show here.'
          }
          action={
            owner ? (
              <Button asChild size="sm">
                <Link href="/brand/marketplace/create">New listing</Link>
              </Button>
            ) : undefined
          }
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <ul className="divide-y divide-hairline">
            {items.map((l) => {
              const status = STATUS[l.status] ?? { label: l.status, tone: 'neutral' as const }
              return (
                <li key={l.id} className="flex items-center gap-3 px-4 py-3">
                  {l.images[0] ? (
                    <ContentImage
                      src={l.images[0]}
                      className="size-14 shrink-0 rounded-sm border border-border object-cover"
                      fallback={<NoPhoto />}
                    />
                  ) : (
                    <NoPhoto />
                  )}
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <p className="truncate type-title-sm text-text-primary">{l.title}</p>
                    <p className="type-caption text-text-secondary">
                      <span className="font-display font-semibold tabular-nums text-text-primary">
                        {formatRupees(l.price)}
                      </span>
                      {[l.condition, l.category, `listed ${formatDate(l.createdAt)}`]
                        .filter(Boolean)
                        .map((x) => ` · ${x}`)
                        .join('')}
                    </p>
                  </div>
                  {/* A phone has no room for "Active", but must still say sold or inactive. */}
                  <Badge
                    tone={status.tone}
                    size="sm"
                    className={l.status === 'ACTIVE' ? 'hidden sm:inline-flex' : undefined}
                  >
                    {status.label}
                  </Badge>
                  {/* A draft or an inactive item opens for its seller, the owner, and no one else. */}
                  {(owner || l.status === 'ACTIVE' || l.status === 'SOLD') && (
                    <Button asChild variant="ghost" size="icon-sm" className="text-text-secondary">
                      <Link
                        href={`/marketplace/${l.id}`}
                        aria-label={`Open the public listing for ${l.title}`}
                      >
                        <ArrowSquareOutIcon size={18} />
                      </Link>
                    </Button>
                  )}
                </li>
              )
            })}
          </ul>
          <TablePagination
            page={page}
            pageSize={PAGE_SIZE}
            total={total}
            onPageChange={setPage}
            itemLabel="listings"
            loading={listings.isFetching}
          />
        </Card>
      )}
    </BrandPage>
  )
}
