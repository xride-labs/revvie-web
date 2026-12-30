import { describe, expect, it } from 'vitest'

import listingOffersFixture from './__fixtures__/listing-offers.json'
import listingViewerFixture from './__fixtures__/listing-viewer.json'
import myOfferFixture from './__fixtures__/my-offer.json'
import {
  listingOffersResponseSchema,
  listingViewerStateSchema,
  makeOfferInputSchema,
  myOfferResponseSchema,
} from './schemas'
import { buyerCanWithdraw, canSendOffer, counterNote, sellerActionsFor } from './status'

describe('offer schemas', () => {
  it('parses the seller view of GET /marketplace/:id/offers', () => {
    const result = listingOffersResponseSchema.safeParse(listingOffersFixture)
    expect(result.success, JSON.stringify(result.error?.issues, null, 2)).toBe(true)
    expect(result.data?.summary.highestOffer).toBe(5000)
    expect(result.data?.offers[0].buyer?.name).toBe('Asha Rao')
  })

  it('parses GET /marketplace/:id/offers/my, including the explicit null', () => {
    expect(myOfferResponseSchema.safeParse(myOfferFixture).success).toBe(true)
    expect(myOfferResponseSchema.parse({ offer: null }).offer).toBeNull()
  })

  it('reads the per-viewer fields of GET /marketplace/:id (highestOffer is a number)', () => {
    const state = listingViewerStateSchema.parse(listingViewerFixture)
    expect(state.isWishlisted).toBe(true)
    expect(state.offerSummary?.highestOffer).toBe(5000)
  })

  it('defaults isWishlisted to false when an older backend omits it', () => {
    const state = listingViewerStateSchema.parse({ sellerId: 'u1' })
    expect(state.isWishlisted).toBe(false)
    expect(state.offerSummary).toBeUndefined()
  })

  it('keeps the seller counter beside the buyer offer', () => {
    const { offer } = myOfferResponseSchema.parse({
      offer: {
        id: 'o1',
        listingId: 'l1',
        buyerId: 'u1',
        status: 'NEGOTIATING',
        offeredPrice: 900,
        counterAmount: 950,
        createdAt: '2026-12-30T10:00:00.000Z',
      },
    })
    expect(offer?.counterAmount).toBe(950)
  })

  it('shows the seller note without repeating the counter amount', () => {
    expect(counterNote("Seller's counter: ₹1,50,000. Cash only.")).toBe('Cash only.')
    expect(counterNote("Seller's counter: ₹950.")).toBeNull()
    expect(counterNote('Is this still available?')).toBe('Is this still available?')
    expect(counterNote(null)).toBeNull()
  })

  it('rejects zero or negative offers, like the backend', () => {
    expect(makeOfferInputSchema.safeParse({ offeredPrice: 0 }).success).toBe(false)
    expect(makeOfferInputSchema.safeParse({ offeredPrice: -5 }).success).toBe(false)
    expect(makeOfferInputSchema.safeParse({ offeredPrice: 4500 }).success).toBe(true)
  })
})

describe('offer status rules', () => {
  it('lets the seller accept or decline a live offer, and close an accepted one', () => {
    expect(sellerActionsFor('OFFER_MADE')).toEqual(['ACCEPTED', 'REJECTED'])
    expect(sellerActionsFor('NEGOTIATING')).toEqual(['ACCEPTED', 'REJECTED'])
    expect(sellerActionsFor('ACCEPTED')).toEqual(['DEAL_DONE', 'REJECTED'])
  })

  it('offers the seller nothing on a finished offer', () => {
    for (const status of ['DEAL_DONE', 'REJECTED', 'WITHDRAWN', 'EXPIRED'] as const) {
      expect(sellerActionsFor(status)).toEqual([])
    }
  })

  it('lets the buyer withdraw only a live offer', () => {
    expect(buyerCanWithdraw('OFFER_MADE')).toBe(true)
    expect(buyerCanWithdraw('ACCEPTED')).toBe(true)
    expect(buyerCanWithdraw('REJECTED')).toBe(false)
    expect(buyerCanWithdraw('WITHDRAWN')).toBe(false)
  })

  it('mirrors the POST guards for sending an offer', () => {
    const base = { isSeller: false, allowBids: true, listingStatus: 'ACTIVE' }
    expect(canSendOffer(base)).toBe(true)
    expect(canSendOffer({ ...base, isSeller: true })).toBe(false)
    expect(canSendOffer({ ...base, allowBids: false })).toBe(false)
    expect(canSendOffer({ ...base, listingStatus: 'SOLD' })).toBe(false)
  })
})
