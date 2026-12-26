/**
 * Marketplace offer routes (backend `src/routes/marketplace/marketplace.routes.ts`, all
 * behind `requireAuth` + `requireMarketplaceEnabled`).
 *
 * - `POST   /marketplace/:id/offers`           buyer makes or changes their offer (upsert;
 *                                               one offer per buyer per listing)
 * - `GET    /marketplace/:id/offers/my`         the caller's own offer, or `{ offer: null }`
 * - `GET    /marketplace/:id/offers`            every offer on the listing (seller or admin only)
 * - `PATCH  /marketplace/:id/offers/:offerId`   status change: buyer may WITHDRAW; seller may
 *                                               ACCEPT / REJECT / mark DEAL_DONE (listing → SOLD)
 */
export const OFFER_ENDPOINTS = {
  list: (listingId: string) => `/marketplace/${listingId}/offers`,
  mine: (listingId: string) => `/marketplace/${listingId}/offers/my`,
  detail: (listingId: string, offerId: string) =>
    `/marketplace/${listingId}/offers/${offerId}`,
} as const
