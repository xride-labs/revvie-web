import type { Metadata } from 'next'

import { ShareRedirect } from '@/components/share/share-redirect'
import { getApkManifest } from '@/lib/apk-manifest.server'
import { formatPrice, humanizeEnum } from '../../_lib/format'
import { shareMetadata } from '../../_lib/metadata'
import { getListingPreview } from '../../_lib/previews'

interface PageProps {
  params: Promise<{ id: string }>
}

const FALLBACK_DESCRIPTION =
  'Someone shared a marketplace listing with you. Open it in the Revvie app to see photos and message the seller.'

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params
  const listing = await getListingPreview(id)
  return shareMetadata({
    title: listing ? `${listing.title} · Revvie marketplace` : 'A listing on Revvie',
    description: listing
      ? [
          formatPrice(listing.price, listing.currency),
          humanizeEnum(listing.condition),
          listing.locationLabel,
        ]
          .filter(Boolean)
          .join(' · ')
      : FALLBACK_DESCRIPTION,
    path: `/m/${encodeURIComponent(id)}`,
    image: listing?.images[0],
  })
}

export default async function ListingSharePage({ params }: PageProps) {
  const { id } = await params
  const [listing, manifest] = await Promise.all([getListingPreview(id), getApkManifest()])
  const sold = listing?.status === 'SOLD'
  return (
    <ShareRedirect
      kind="listing"
      id={id}
      manifest={manifest}
      eyebrow={sold ? 'Sold on Revvie' : 'Listing shared on Revvie'}
      title={listing?.title ?? 'A listing on Revvie'}
      description={
        listing
          ? 'Open it in the Revvie app to see every photo and message the seller.'
          : FALLBACK_DESCRIPTION
      }
      imageUrl={listing?.images[0]}
      imageAlt={listing ? `Photo of ${listing.title}` : undefined}
      facts={
        listing
          ? [
              { label: 'Price', value: formatPrice(listing.price, listing.currency) },
              { label: 'Condition', value: humanizeEnum(listing.condition) },
              { label: 'Category', value: humanizeEnum(listing.category) },
              { label: 'Location', value: listing.locationLabel },
              ...(listing.seller?.name
                ? [{ label: 'Seller', value: listing.seller.name }]
                : []),
            ]
          : undefined
      }
    />
  )
}
