import type { Metadata } from 'next'

import { SITE } from '@/config/site'
import { getPublicListing } from '@/features/marketplace/server'

import { ListingDetail } from './_components/listing-detail'
import { listingJsonLd, listingMetadata, serializeJsonLd } from './_lib/structured-data'

interface PageProps {
  params: Promise<{ id: string }>
}

/** A failed upstream call must not break the page: the client view retries on its own. */
async function loadPublicListing(id: string) {
  try {
    return { listing: await getPublicListing(id), failed: false }
  } catch {
    return { listing: null, failed: true }
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params
  const { listing, failed } = await loadPublicListing(id)
  if (failed) return { title: 'Marketplace listing' }
  return listingMetadata(listing, id)
}

/**
 * Listing detail. The public record is rendered on the server (so link previews, search
 * engines and visitors without JavaScript get the real content); the client view then adds
 * what depends on the viewer: their offer, their saved state, seller tools.
 */
export default async function ListingPage({ params }: PageProps) {
  const { id } = await params
  const { listing } = await loadPublicListing(id)

  return (
    <>
      {listing && (
        <script
          type="application/ld+json"
          // JSON-LD must be inline; serializeJsonLd escapes "<" so it cannot break out.
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(listingJsonLd(listing, SITE.url)) }}
        />
      )}
      <ListingDetail listingId={id} initialListing={listing} />
    </>
  )
}
