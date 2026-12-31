import Link from 'next/link'
import { ImageIcon } from '@phosphor-icons/react/ssr'

import { ContentImage } from '@/components/patterns/content-image'
import { Badge } from '@/components/ui/badge'
import type { PublicListing } from '@/features/marketplace/schemas'

import { formatDistance, formatPrice, metaLine } from '../_lib/format'

/**
 * One listing in the browse grid. The whole card is the link (01 §4.3 pressable card); the
 * listing photo is user content, so it is allowed here. Metadata is plain text joined by
 * " · ", with at most one badge ("Sponsored": the backend marks a running paid boost).
 */
export function ListingCard({ listing }: { listing: PublicListing }) {
  const cover = listing.images[0]
  const name = listing.seller.name || 'Seller'
  const seller = listing.club ? `${name} · ${listing.club.name}` : name
  // Distance first, so a long place name never pushes it out of sight.
  const place = metaLine(formatDistance(listing.distanceKm), listing.locationLabel)
  const noPhoto = (
    <div className="flex size-full items-center justify-center text-text-muted">
      <ImageIcon size={28} aria-hidden />
      <span className="sr-only">No photo</span>
    </div>
  )

  return (
    <Link
      href={`/marketplace/${listing.id}`}
      className="group flex h-full flex-col overflow-hidden rounded-lg border border-border bg-surface transition-[border-color,transform] duration-150 ease-out hover:border-border-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100"
    >
      <div className="relative aspect-[4/3] shrink-0 overflow-hidden bg-elevated">
        {cover ? (
          <ContentImage
            src={cover}
            fallback={noPhoto}
            loading="lazy"
            decoding="async"
            className="size-full object-cover"
          />
        ) : (
          noPhoto
        )}
        {listing.featured && (
          <Badge tone="brand" appearance="solid" size="sm" className="absolute top-3 left-3">
            Sponsored
          </Badge>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-4">
        <p className="type-metric text-text-primary">
          {formatPrice(listing.price, listing.currency)}
        </p>
        <h2 className="line-clamp-2 type-title-sm break-words text-text-primary group-hover:underline group-hover:decoration-border-light group-hover:underline-offset-4">
          {listing.title}
        </h2>
        <div className="mt-auto flex flex-col gap-1 pt-2">
          {place && <p className="truncate type-caption text-text-secondary">{place}</p>}
          <p className="truncate type-caption text-text-muted">
            {metaLine(listing.condition, seller)}
          </p>
        </div>
      </div>
    </Link>
  )
}
