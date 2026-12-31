'use client'

import { useState } from 'react'
import Link from 'next/link'

import {
  EmptyState,
  ErrorState,
  SectionHeader,
  TableMessageRow,
  TablePagination,
  TableSkeletonRows,
} from '@/components/patterns'
import { ContentImage } from '@/components/patterns/content-image'
import { Card } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useGetClubMarketplaceQuery } from '@/features/club-console/api'
import { formatDate, formatPrice, joinMeta } from '@/features/club-console/lib'

const PAGE_SIZE = 20

/**
 * The club's own market (`GET /clubs/:id/marketplace`, members only): active listings
 * members posted into this club, featured first.
 */
export function MarketTab({ clubId }: { clubId: string }) {
  const [page, setPage] = useState(1)
  const { data, isLoading, isFetching, isError, error, refetch } = useGetClubMarketplaceQuery({
    clubId,
    page,
  })
  const listings = data?.items ?? []
  const total = data?.pagination.total

  return (
    <section aria-labelledby="club-market-heading">
      <SectionHeader
        id="club-market-heading"
        title="Club market"
        description="Gear and bikes members listed for this club."
      />
      {isError ? (
        <ErrorState what="load the club market" error={error} onRetry={refetch} retrying={isFetching} />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <Table aria-label="Club listings" aria-busy={isFetching}>
            <TableHeader>
              <TableRow>
                <TableHead>Listing</TableHead>
                <TableHead numeric>Price</TableHead>
                <TableHead className="hidden md:table-cell">Seller</TableHead>
                <TableHead className="hidden lg:table-cell">Listed</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableSkeletonRows rows={4} columns={4} />
              ) : listings.length === 0 ? (
                <TableMessageRow colSpan={4}>
                  <EmptyState
                    bare
                    title="Nothing listed in this club"
                    description="Members post listings to the club from the Revvie app."
                  />
                </TableMessageRow>
              ) : (
                listings.map((listing) => (
                  <TableRow key={listing.id}>
                    <TableCell primary className="whitespace-normal">
                      <div className="flex min-w-0 items-center gap-3">
                        {listing.images[0] ? (
                          <ContentImage
                            src={listing.images[0]}
                            className="size-11 shrink-0 rounded-sm bg-elevated object-cover"
                            fallback={<span aria-hidden className="size-11 shrink-0 rounded-sm bg-elevated" />}
                          />
                        ) : (
                          <span aria-hidden className="size-11 shrink-0 rounded-sm bg-elevated" />
                        )}
                        <div className="flex min-w-0 flex-col">
                          <Link
                            href={`/marketplace/${listing.id}`}
                            className="w-fit type-title-sm text-text-primary hover:underline hover:underline-offset-4"
                          >
                            {listing.title}
                          </Link>
                          <span className="type-caption text-text-secondary">
                            {joinMeta(listing.category, listing.condition, listing.featured ? 'Sponsored' : null) || '—'}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell numeric>{formatPrice(listing.price, listing.currency)}</TableCell>
                    <TableCell className="hidden md:table-cell">
                      {listing.seller ? (
                        <Link
                          href={`/profile/${listing.seller.id}`}
                          className="hover:underline hover:underline-offset-4"
                        >
                          {listing.seller.name || 'Unnamed rider'}
                        </Link>
                      ) : (
                        '—'
                      )}
                    </TableCell>
                    <TableCell className="hidden text-text-secondary lg:table-cell">
                      {formatDate(listing.createdAt)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          {(total ?? 0) > PAGE_SIZE && (
            <TablePagination
              page={page}
              pageSize={PAGE_SIZE}
              total={total}
              onPageChange={setPage}
              itemLabel="listings"
              loading={isFetching}
            />
          )}
        </Card>
      )}
    </section>
  )
}
