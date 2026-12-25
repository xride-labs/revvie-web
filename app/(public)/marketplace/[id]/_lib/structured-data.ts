import type { Metadata } from 'next'

import type { PublicListingDetail } from '@/features/marketplace/schemas'

import { categoryLabel } from '../../_lib/browse-params'
import { formatPrice, metaLine, truncate } from '../../_lib/format'

/**
 * Per-listing SEO: page metadata (title, description, canonical, Open Graph / Twitter card
 * with the cover photo) and schema.org Product JSON-LD. Everything is read from the public
 * listing record; nothing is invented (no ratings unless the listing has real reviews).
 */

export function listingPath(id: string) {
  return `/marketplace/${id}`
}

export function listingMetadata(listing: PublicListingDetail | null, id: string): Metadata {
  if (!listing) {
    return {
      title: 'Listing not available',
      description: 'This marketplace listing is not public, or it has been removed.',
      robots: { index: false, follow: true },
    }
  }

  const price = formatPrice(listing.price, listing.currency)
  const title = `${listing.title} · ${price}`
  const summary = metaLine(
    price,
    listing.condition,
    categoryLabel(listing.category),
    listing.locationLabel,
  )
  const description = truncate(
    listing.description ? `${summary}. ${listing.description}` : `${summary}. Listed on Revvie Marketplace.`,
    160,
  )
  const cover = listing.images[0]
  const path = listingPath(id)

  return {
    title,
    description,
    alternates: { canonical: path },
    // Sold or hidden listings stay reachable by link but drop out of search results.
    ...(listing.status !== 'ACTIVE' ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      title,
      description,
      url: path,
      type: 'website',
      ...(cover ? { images: [{ url: cover, alt: listing.title }] } : {}),
    },
    twitter: {
      card: cover ? 'summary_large_image' : 'summary',
      title,
      description,
      ...(cover ? { images: [cover] } : {}),
    },
  }
}

const SCHEMA_CONDITION: Record<string, string> = {
  New: 'https://schema.org/NewCondition',
  'Like New': 'https://schema.org/UsedCondition',
  Good: 'https://schema.org/UsedCondition',
  Fair: 'https://schema.org/UsedCondition',
  Poor: 'https://schema.org/DamagedCondition',
}

const SCHEMA_AVAILABILITY: Record<string, string> = {
  ACTIVE: 'https://schema.org/InStock',
  SOLD: 'https://schema.org/SoldOut',
  INACTIVE: 'https://schema.org/Discontinued',
}

export function listingJsonLd(listing: PublicListingDetail, siteUrl: string) {
  const url = new URL(listingPath(listing.id), siteUrl).toString()
  const itemCondition = listing.condition ? SCHEMA_CONDITION[listing.condition] : undefined
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: listing.title,
    ...(listing.description ? { description: truncate(listing.description, 5000) } : {}),
    ...(listing.images.length ? { image: listing.images.slice(0, 10) } : {}),
    ...(listing.category ? { category: listing.category } : {}),
    url,
    offers: {
      '@type': 'Offer',
      url,
      price: listing.price,
      priceCurrency: listing.currency,
      availability: SCHEMA_AVAILABILITY[listing.status] ?? 'https://schema.org/InStock',
      ...(itemCondition ? { itemCondition } : {}),
    },
    ...(listing.rating !== null && listing.ratingCount > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: listing.rating,
            reviewCount: listing.ratingCount,
          },
        }
      : {}),
  }
}

/** Serialises JSON-LD for a <script> tag; escapes "<" so listing text cannot close the tag. */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c')
}
