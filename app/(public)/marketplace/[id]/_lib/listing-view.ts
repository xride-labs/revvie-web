import type { ListingDetails } from '@/entities/listing/model'
import type { PublicListingDetail } from '@/features/marketplace/schemas'
import { listingViewerStateSchema, type ListingViewerState } from '@/features/offers/schemas'

/**
 * One shape for the detail page, whichever route answered:
 * - `GET /public/marketplace/:id` (server render, every visitor; hides drafts and
 *   club-only listings);
 * - `GET /marketplace/:id` (signed in; adds the viewer's offer, saved state and, for the
 *   seller, drafts).
 */
export interface ListingView {
  id: string
  title: string
  description: string
  price: number
  currency: string
  category: string | null
  condition: string | null
  images: string[]
  locationLabel: string | null
  allowBids: boolean
  /** ACTIVE | SOLD | INACTIVE | DRAFT (drafts only reach the seller). */
  status: string
  featured: boolean
  createdAt: string
  specifications: Array<{ key: string; label: string; value: string }>
  seller: { id: string; name: string; avatar: string | null }
  clubName: string | null
  interestCount: number
}

const KNOWN_SPEC_LABELS: Record<string, string> = {
  year: 'Year',
  make: 'Make',
  model: 'Model',
  mileageKm: 'Odometer',
  mileage: 'Odometer',
  engineCc: 'Engine',
  tags: 'Features',
}

const SPEC_UNITS: Record<string, string> = { mileageKm: ' km', engineCc: ' cc' }

function humanizeKey(key: string): string {
  const spaced = key
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .trim()
    .toLowerCase()
  return spaced.charAt(0).toUpperCase() + spaced.slice(1)
}

/**
 * `specifications` is a JSON string column written in two shapes: the app saves a list of
 * tags (`["Waterproof"]`), the web form an object of facts (`{"year":2021}`), and the app
 * adds its tags to such an object as `tags`. Only flat values and lists of text are shown; anything else (or malformed JSON) is skipped rather
 * than rendered as "[object Object]".
 */
export function parseSpecifications(raw: string | null | undefined): ListingView['specifications'] {
  if (!raw) return []
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return []
  }
  if (!parsed || typeof parsed !== 'object') return []
  const entries = Array.isArray(parsed)
    ? ([['features', parsed]] as Array<[string, unknown]>)
    : Object.entries(parsed as Record<string, unknown>)

  return entries.flatMap(([key, value]) => {
    const text = specificationText(key, value)
    if (!text) return []
    return [{ key, label: KNOWN_SPEC_LABELS[key] ?? humanizeKey(key), value: text }]
  })
}

function specificationText(key: string, value: unknown): string {
  if (Array.isArray(value)) {
    return value
      .filter((item): item is string => typeof item === 'string' && !!item.trim())
      .map((item) => item.trim())
      .join(', ')
  }
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  const unit = SPEC_UNITS[key] ?? ''
  if (typeof value === 'number') {
    // Group digits only for measured values (18,250 km), never for a year.
    return `${unit ? value.toLocaleString('en-IN') : value}${unit}`
  }
  return typeof value === 'string' && value.trim() ? `${value.trim()}${unit}` : ''
}

export function fromPublicListing(listing: PublicListingDetail): ListingView {
  return {
    id: listing.id,
    title: listing.title,
    description: listing.description ?? '',
    price: listing.price,
    currency: listing.currency,
    category: listing.category,
    condition: listing.condition,
    images: listing.images.filter(Boolean),
    locationLabel: listing.locationLabel,
    allowBids: listing.allowBids,
    status: listing.status,
    featured: listing.featured,
    createdAt: listing.createdAt,
    specifications: parseSpecifications(listing.specifications),
    seller: {
      id: listing.seller.id,
      // Accounts made with an email code may have an empty name.
      name: listing.seller.name || 'Seller',
      avatar: listing.seller.avatar,
    },
    clubName: listing.club?.name ?? null,
    interestCount: listing.interestCount,
  }
}

/**
 * The authenticated detail carries no club name (only `clubId`); keep the public one when
 * we have it so the page does not flicker the club line away after sign-in data arrives.
 */
export function fromAuthedListing(
  listing: ListingDetails,
  publicFallback?: PublicListingDetail | null,
): ListingView {
  const viewer = readViewerState(listing)
  return {
    id: listing.id,
    title: listing.title,
    description: listing.description ?? '',
    price: listing.price,
    currency: listing.currency ?? 'INR',
    category: listing.category ?? null,
    condition: listing.condition ?? null,
    images: (listing.images ?? []).filter(Boolean),
    locationLabel: listing.locationLabel ?? null,
    allowBids: listing.allowBids ?? true,
    status: String(listing.status),
    featured: !!listing.featured,
    createdAt: listing.createdAt,
    specifications: parseSpecifications(listing.specifications),
    seller: {
      id: listing.seller?.id ?? listing.sellerId,
      name: listing.seller?.name || 'Seller',
      avatar: listing.seller?.avatar ?? null,
    },
    clubName: publicFallback?.club?.name ?? null,
    interestCount:
      viewer?.offerSummary?.interestCount ?? publicFallback?.interestCount ?? 0,
  }
}

/** The per-viewer fields of `GET /marketplace/:id`, or null if the payload lacks them. */
export function readViewerState(listing: unknown): ListingViewerState | null {
  const parsed = listingViewerStateSchema.safeParse(listing)
  return parsed.success ? parsed.data : null
}

export const LISTING_STATUS_LABEL: Record<string, string> = {
  ACTIVE: 'For sale',
  SOLD: 'Sold',
  INACTIVE: 'Hidden',
  DRAFT: 'Draft',
}
