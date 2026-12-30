import { describe, expect, it } from 'vitest'

import type { ListingDetails } from '@/entities/listing/model'
import type { PublicListingDetail } from '@/features/marketplace/schemas'

import { fromAuthedListing, fromPublicListing, parseSpecifications, readViewerState } from './listing-view'
import { listingJsonLd, listingMetadata, serializeJsonLd } from './structured-data'

const publicListing: PublicListingDetail = {
  id: 'cmt4dabrn017rosd2xiz4jqpo',
  title: 'Himalayan 411, single owner',
  price: 185000,
  currency: 'INR',
  condition: 'Good',
  category: 'Motorcycle',
  subcategory: null,
  images: ['https://res.cloudinary.com/demo/a.jpg', 'https://res.cloudinary.com/demo/b.jpg'],
  locationLabel: 'Pune',
  allowBids: true,
  status: 'ACTIVE',
  featured: false,
  seller: { id: 'seller-1', name: 'Asha Rao', avatar: null },
  club: { id: 'club-1', name: 'Deccan Riders' },
  rating: null,
  ratingCount: 0,
  createdAt: '2026-12-20T10:00:00.000Z',
  description: 'Serviced in November. </script><script>alert(1)</script>',
  videos: [],
  specifications: JSON.stringify({ year: 2021, make: 'Royal Enfield', mileageKm: 18250, nested: { a: 1 } }),
  latitude: null,
  longitude: null,
  interestCount: 3,
}

describe('parseSpecifications', () => {
  it('lists flat values with readable labels and units', () => {
    expect(parseSpecifications(publicListing.specifications)).toEqual([
      { key: 'year', label: 'Year', value: '2021' },
      { key: 'make', label: 'Make', value: 'Royal Enfield' },
      { key: 'mileageKm', label: 'Odometer', value: '18,250 km' },
    ])
  })

  it('humanises unknown keys and ignores bad JSON', () => {
    expect(parseSpecifications('{"tyreSize":"110/80"}')).toEqual([
      { key: 'tyreSize', label: 'Tyre size', value: '110/80' },
    ])
    expect(parseSpecifications('{not json')).toEqual([])
    expect(parseSpecifications('[1,2]')).toEqual([])
    expect(parseSpecifications(null)).toEqual([])
  })

  it('reads the tag list the app writes', () => {
    expect(parseSpecifications('["ISI Certified","Waterproof",""]')).toEqual([
      { key: 'features', label: 'Features', value: 'ISI Certified, Waterproof' },
    ])
    expect(parseSpecifications('[]')).toEqual([])
  })

  it('reads a list kept beside the bike facts', () => {
    // The app keeps its tags under `tags` when it edits a listing the web made.
    expect(parseSpecifications('{"year":2021,"tags":["Dual Visor"]}')).toEqual([
      { key: 'year', label: 'Year', value: '2021' },
      { key: 'tags', label: 'Features', value: 'Dual Visor' },
    ])
  })
})

describe('listing view', () => {
  it('maps the public record', () => {
    const view = fromPublicListing(publicListing)
    expect(view.seller.id).toBe('seller-1')
    expect(view.clubName).toBe('Deccan Riders')
    expect(view.interestCount).toBe(3)
  })

  it('prefers the authenticated record and keeps the public club name', () => {
    const authed = {
      ...publicListing,
      sellerId: 'seller-1',
      status: 'DRAFT',
      videos: [],
      visibility: 'PUBLIC',
      featuredUntil: null,
      clubId: 'club-1',
      isWishlisted: true,
      offers: [],
      offerSummary: {
        totalOffers: 0,
        activeOffers: 0,
        highestOffer: null,
        myOffer: null,
        interestCount: 5,
      },
    } as unknown as ListingDetails
    const view = fromAuthedListing(authed, publicListing)
    expect(view.status).toBe('DRAFT')
    expect(view.clubName).toBe('Deccan Riders')
    expect(view.interestCount).toBe(5)
    expect(readViewerState(authed)?.isWishlisted).toBe(true)
  })
})

describe('listing SEO', () => {
  it('builds title, canonical and a cover image card', () => {
    const meta = listingMetadata(publicListing, publicListing.id)
    expect(meta.title).toBe('Himalayan 411, single owner · ₹1,85,000')
    expect(meta.alternates?.canonical).toBe(`/marketplace/${publicListing.id}`)
    expect(meta.openGraph?.images).toEqual([
      { url: publicListing.images[0], alt: publicListing.title },
    ])
    expect(meta.robots).toBeUndefined()
    expect(String(meta.description).length).toBeLessThanOrEqual(160)
  })

  it('keeps sold listings out of the index and hides unknown ones', () => {
    expect(listingMetadata({ ...publicListing, status: 'SOLD' }, 'x').robots).toEqual({
      index: false,
      follow: true,
    })
    expect(listingMetadata(null, 'x').robots).toEqual({ index: false, follow: true })
  })

  it('emits Product JSON-LD with no invented rating', () => {
    const ld = listingJsonLd(publicListing, 'https://revvie.xride-labs.in')
    expect(ld.offers).toMatchObject({
      price: 185000,
      priceCurrency: 'INR',
      availability: 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/UsedCondition',
    })
    expect(ld).not.toHaveProperty('aggregateRating')
  })

  it('escapes "<" so listing text cannot close the script tag', () => {
    const json = serializeJsonLd(listingJsonLd(publicListing, 'https://revvie.xride-labs.in'))
    expect(json).not.toContain('</script>')
    expect(JSON.parse(json).description).toContain('</script>')
  })
})
