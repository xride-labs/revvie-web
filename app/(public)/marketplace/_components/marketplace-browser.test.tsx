import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { PublicListing } from '@/features/marketplace/schemas'

import { AREA_COOKIE } from '../_lib/area'
import { parseBrowseParams } from '../_lib/browse-params'
import { ListingCard } from './listing-card'
import { MarketplaceBrowser } from './marketplace-browser'

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }))
vi.mock('next/navigation', () => ({ useRouter: () => router }))
vi.mock('./sell-cta', () => ({ SellCta: () => null }))

const listing: PublicListing = {
  id: 'l1',
  title: 'Touring jacket',
  price: 4000,
  currency: 'INR',
  condition: 'Good',
  category: 'Gear',
  subcategory: null,
  images: [],
  locationLabel: 'Baner, Pune',
  allowBids: true,
  status: 'ACTIVE',
  featured: false,
  seller: { id: 'u1', name: 'Asha Rao', avatar: null },
  club: null,
  rating: null,
  ratingCount: 0,
  createdAt: '2026-12-30T10:00:00.000Z',
}

const pune = { lat: 18.52, lng: 73.86, radiusKm: 50, label: 'Pune' }

describe('marketplace browse', () => {
  beforeEach(() => {
    router.push.mockReset()
    document.cookie = `${AREA_COOKIE}=; Max-Age=0; Path=/`
  })

  it('says "All India" until a city is chosen, then remembers the city', () => {
    render(
      <MarketplaceBrowser
        listings={[listing]}
        total={1}
        params={parseBrowseParams({})}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Area: All India' }))

    fireEvent.click(screen.getByRole('button', { name: '100 km' }))
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search cities' }), {
      target: { value: 'pun' },
    })
    fireEvent.click(screen.getByRole('button', { name: /^Pune/ }))

    expect(router.push).toHaveBeenCalledWith(
      '/marketplace?lat=18.52&lng=73.86&radius=100&place=Pune',
      { scroll: false },
    )
    expect(document.cookie).toContain(AREA_COOKIE)
  })

  it('goes back to All India and forgets the city', () => {
    render(
      <MarketplaceBrowser
        listings={[listing]}
        total={1}
        params={parseBrowseParams({}, pune)}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Area: Pune · 50 km' }))
    fireEvent.click(screen.getByRole('button', { name: 'Show all India' }))
    expect(router.push).toHaveBeenCalledWith('/marketplace', { scroll: false })
    expect(document.cookie).not.toContain(AREA_COOKIE)
  })

  it('offers a wider circle when the area has nothing', () => {
    render(
      <MarketplaceBrowser listings={[]} total={0} params={parseBrowseParams({}, pune)} />,
    )
    expect(screen.getByText('Nothing within 50 km of Pune')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Widen to 100 km' }))
    expect(router.push).toHaveBeenCalledWith(
      '/marketplace?lat=18.52&lng=73.86&radius=100&place=Pune',
      { scroll: false },
    )
  })

  it('labels a boosted listing "Sponsored" and shows where and how far it is', () => {
    render(<ListingCard listing={{ ...listing, featured: true, distanceKm: 3.4 }} />)
    expect(screen.getByText('Sponsored')).toBeInTheDocument()
    expect(screen.getByText('3 km · Baner, Pune')).toBeInTheDocument()
    expect(screen.queryByText('Featured')).not.toBeInTheDocument()
  })
})
