import type { OfferStatus, OfferUpdateStatus } from './schemas'

/**
 * Offer lifecycle rules, mirrored from the backend PATCH handler so the UI only ever offers
 * a transition the API will accept:
 * - buyer: may WITHDRAW (any time the offer is still live);
 * - seller: ACCEPTED / REJECTED on a live offer, DEAL_DONE after accepting (the backend then
 *   marks the listing SOLD).
 */

export type OfferTone = 'neutral' | 'info' | 'warning' | 'live' | 'danger'

export const OFFER_STATUS_META: Record<OfferStatus, { label: string; tone: OfferTone }> = {
  INTERESTED: { label: 'Interested', tone: 'neutral' },
  OFFER_MADE: { label: 'Offer sent', tone: 'info' },
  NEGOTIATING: { label: 'Updated', tone: 'info' },
  ACCEPTED: { label: 'Accepted', tone: 'live' },
  DEAL_DONE: { label: 'Deal done', tone: 'live' },
  REJECTED: { label: 'Declined', tone: 'danger' },
  WITHDRAWN: { label: 'Withdrawn', tone: 'neutral' },
  EXPIRED: { label: 'Expired', tone: 'neutral' },
}

/** Offers that still count: the buyer can withdraw them and the seller can act on them. */
export const LIVE_OFFER_STATUSES: readonly OfferStatus[] = [
  'OFFER_MADE',
  'NEGOTIATING',
  'ACCEPTED',
]

export function isLiveOffer(status: OfferStatus): boolean {
  return LIVE_OFFER_STATUSES.includes(status)
}

/** The seller's next steps for one offer, in display order. */
export function sellerActionsFor(status: OfferStatus): OfferUpdateStatus[] {
  switch (status) {
    case 'INTERESTED':
    case 'OFFER_MADE':
    case 'NEGOTIATING':
      return ['ACCEPTED', 'REJECTED']
    case 'ACCEPTED':
      return ['DEAL_DONE', 'REJECTED']
    default:
      return []
  }
}

/**
 * A counter is stored with a message that starts "Seller's counter: ₹950." The amount is
 * already on screen, so only what the seller added after it is shown.
 */
export function counterNote(message: string | null | undefined): string | null {
  if (!message) return null
  return message.replace(/^Seller's counter: \D*[\d,]+(?:\.\d+)?\.\s*/, '') || null
}

export function buyerCanWithdraw(status: OfferStatus): boolean {
  return isLiveOffer(status)
}

/**
 * Whether a signed-in viewer may send (or change) an offer. Mirrors the POST guards: not the
 * seller, the listing is ACTIVE and the seller allows bids.
 */
export function canSendOffer(input: {
  isSeller: boolean
  allowBids: boolean
  listingStatus: string
}): boolean {
  return !input.isSeller && input.allowBids && input.listingStatus === 'ACTIVE'
}
