/**
 * Every backend path this feature touches.
 *
 * "Save for later" is the backend WISHLIST (`POST /marketplace/:id/wishlist`, a toggle, and
 * `GET /marketplace/wishlist`). The old client called `/marketplace/:id/save`, which never
 * existed. The wishlist hook lives in `features/wishlist` (this module's hooks are frozen
 * for the redesign); offers live in `features/offers`.
 */
export const MARKETPLACE_ENDPOINTS = {
  list: '/marketplace',
  myListings: '/marketplace/my-listings',
  detail: (listingId: string) => `/marketplace/${listingId}`,
  interests: (listingId: string) => `/marketplace/${listingId}/interests`,
  offers: (listingId: string) => `/marketplace/${listingId}/offers`,
  /** Unauthenticated — backs the landing page teaser and the public /marketplace pages. */
  publicList: '/public/marketplace',
  publicDetail: (listingId: string) => `/public/marketplace/${listingId}`,
  /** Unauthenticated "contact seller" email relay — no account needed either side. */
  contact: (listingId: string) => `/public/marketplace/${listingId}/contact`,
} as const
