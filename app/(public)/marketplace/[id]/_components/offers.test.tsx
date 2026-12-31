import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { ListingOffer } from '@/features/offers/schemas'

import type { ListingView } from '../_lib/listing-view'
import { BuyerActions } from './buyer-actions'
import { SellerOffers } from './seller-offers'

const api = vi.hoisted(() => ({
  update: vi.fn(),
  saving: false,
  offers: undefined as unknown,
}))
vi.mock('@/features/offers/api', () => ({
  useUpdateListingOfferMutation: () => [api.update, { isLoading: api.saving }],
  useMakeListingOfferMutation: () => [vi.fn(), { isLoading: false }],
  useGetListingOffersQuery: () => ({ data: api.offers, refetch: vi.fn() }),
}))

const listing = {
  id: 'l1',
  price: 1000,
  currency: 'INR',
  status: 'ACTIVE',
  allowBids: true,
} as ListingView

const countered: ListingOffer = {
  id: 'o1',
  listingId: 'l1',
  buyerId: 'b1',
  status: 'NEGOTIATING',
  offeredPrice: 900,
  counterAmount: 950,
  message: "Seller's counter: ₹950. Cash only.",
  createdAt: '2026-12-30T10:00:00.000Z',
  buyer: { id: 'b1', name: 'Ravi' },
}

const buyer = (offer: ListingOffer) => (
  <BuyerActions
    listing={listing}
    signedIn
    myOffer={offer}
    canContact={false}
    onContact={() => {}}
  />
)

describe('offers', () => {
  beforeEach(() => {
    api.update.mockReset()
    api.update.mockReturnValue({ unwrap: () => Promise.resolve({}) })
    api.saving = false
  })

  it('lets the buyer accept the counter, naming the figure they saw', () => {
    render(buyer(countered))
    expect(screen.getByText('Cash only.')).toBeInTheDocument()
    expect(screen.queryByText(/Seller's counter: ₹950/)).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Accept ₹950' }))
    expect(api.update).toHaveBeenCalledWith({
      listingId: 'l1',
      offerId: 'o1',
      status: 'ACCEPTED',
      counterAmount: 950,
    })
  })

  it('cannot be accepted twice while it is being sent', () => {
    api.saving = true
    render(buyer(countered))
    expect(screen.getByRole('button', { name: /accept|sending/i })).toBeDisabled()
  })

  it('shows no accept button without a counter', () => {
    render(
      buyer({ ...countered, status: 'OFFER_MADE', counterAmount: null, message: null }),
    )
    expect(screen.queryByRole('button', { name: /accept/i })).not.toBeInTheDocument()
  })

  it('says the buyer took the counter once accepted', () => {
    render(buyer({ ...countered, status: 'ACCEPTED', offeredPrice: 950 }))
    expect(screen.getByText(/you accepted the counter/i)).toBeInTheDocument()
  })

  it('calls an offer sent after withdrawing a new one, not a change', () => {
    render(buyer({ ...countered, status: 'WITHDRAWN', counterAmount: null, message: null }))
    fireEvent.click(screen.getByRole('button', { name: 'Make a new offer' }))
    expect(screen.getByRole('heading', { name: 'Make an offer' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Send offer' })).toBeInTheDocument()
  })

  it('shows the seller their counter and which figure accepting would take', () => {
    api.offers = {
      listing: { id: 'l1', title: 'Helmet', sellerId: 's1' },
      offers: [countered],
      summary: { totalOffers: 1, highestOffer: 900 },
    }
    render(<SellerOffers listingId="l1" currency="INR" />)
    expect(screen.getByText('Your counter ₹950')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Accept ₹900 offer from Ravi' }),
    ).toBeEnabled()
  })
})
