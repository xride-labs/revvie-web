'use client'

import Link from 'next/link'
import { ArrowSquareOutIcon } from '@phosphor-icons/react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { KeyValueList } from '@/components/patterns'
import type { AdminListingRow } from '@/features/admin/api/moderation'

import { AdminDetailSheet } from '../../_components/admin-detail-sheet'
import {
  LISTING_STATUS,
  formatDate,
  formatMoney,
  humanize,
  statusStyle,
} from '../../_lib/moderation'
import { useConsumerHref } from '@/components/admin/admin-viewer'

/** Listing record from the list row, with hide/restore as the moderation action. */
export function ListingDetailSheet({
  listing,
  onOpenChange,
  onSetStatus,
  busy,
}: {
  listing: AdminListingRow | null
  onOpenChange: (open: boolean) => void
  onSetStatus: (listing: AdminListingRow, status: 'ACTIVE' | 'INACTIVE') => void
  busy: boolean
}) {
  const toConsumer = useConsumerHref()
  if (!listing)
    return <AdminDetailSheet open={false} onOpenChange={onOpenChange} title="" />
  const st = statusStyle(LISTING_STATUS, listing.status)
  const photo = listing.images?.[0]
  return (
    <AdminDetailSheet
      open
      onOpenChange={onOpenChange}
      title={listing.title}
      description={`${formatMoney(listing.price, listing.currency) ?? '—'} · ${listing.seller?.name || 'Unknown seller'}`}
      badges={
        <Badge tone={st.tone} size="sm">
          {st.label}
        </Badge>
      }
      footer={
        <>
          <Button variant="secondary" asChild>
            <Link href={toConsumer(`/marketplace/${listing.id}`)}>
              <ArrowSquareOutIcon size={18} aria-hidden />
              Open listing
            </Link>
          </Button>
          {listing.status === 'INACTIVE' ? (
            <Button
              variant="secondary"
              onClick={() => onSetStatus(listing, 'ACTIVE')}
              disabled={busy}
            >
              Restore listing
            </Button>
          ) : listing.status === 'ACTIVE' ? (
            <Button
              variant="secondary"
              onClick={() => onSetStatus(listing, 'INACTIVE')}
              disabled={busy}
            >
              Hide listing
            </Button>
          ) : null}
        </>
      }
    >
      {photo && (
        // User content from the CDN; plain img so remote hosts outside next.config still load.
        <img
          src={photo}
          alt={`Photo of ${listing.title}`}
          className="aspect-video w-full rounded-lg border border-border bg-elevated object-cover"
        />
      )}
      {listing.description && (
        <p className="whitespace-pre-line type-body-dense text-text-secondary">
          {listing.description}
        </p>
      )}
      <KeyValueList
        columns={2}
        items={[
          { label: 'Price', value: formatMoney(listing.price, listing.currency) },
          {
            label: 'Condition',
            value: listing.condition ? humanize(listing.condition) : null,
          },
          { label: 'Category', value: listing.category },
          { label: 'Subcategory', value: listing.subcategory },
          { label: 'Location', value: listing.locationLabel ?? null },
          { label: 'Photos', value: String(listing.images?.length ?? 0) },
          { label: 'Seller', value: listing.seller?.name || null },
          { label: 'Listed', value: formatDate(listing.createdAt) },
          { label: 'Last updated', value: formatDate(listing.updatedAt) },
          { label: 'Listing ID', value: listing.id, copyable: listing.id, mono: true },
        ]}
      />
    </AdminDetailSheet>
  )
}
