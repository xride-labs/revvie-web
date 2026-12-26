import { marketplaceApi } from '@/core/store/api/services'

/**
 * Marketplace wishlist ("Save"). `POST /marketplace/:id/wishlist` is an idempotent-per-call
 * TOGGLE (it adds the listing, or removes it if already saved) and answers with the new
 * state. The saved state of one listing comes back as `isWishlisted` on
 * `GET /marketplace/:id`, so the toggle invalidates that listing to re-read it. The same list
 * is what the mobile app shows under Saved, so a save here appears there too.
 */
export const WISHLIST_ENDPOINTS = {
  list: '/marketplace/wishlist',
  toggle: (listingId: string) => `/marketplace/${listingId}/wishlist`,
} as const

export interface WishlistToggleResult {
  wishlisted: boolean
}

export const wishlistApiSlice = marketplaceApi.injectEndpoints({
  endpoints: (build) => ({
    toggleListingWishlist: build.mutation<WishlistToggleResult, string>({
      query: (listingId) => ({ url: WISHLIST_ENDPOINTS.toggle(listingId), method: 'POST' }),
      invalidatesTags: (_result, _error, listingId) => [
        { type: 'Listing', id: listingId },
        { type: 'SavedListing', id: 'LIST' },
      ],
    }),
  }),
})

export const { useToggleListingWishlistMutation } = wishlistApiSlice
