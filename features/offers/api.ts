import { marketplaceApi, offersApi } from '@/core/store/api/services'

import { OFFER_ENDPOINTS } from './endpoints'
import type {
  ListingOffer,
  ListingOffersResponse,
  MyOfferResponse,
  OfferMutationResponse,
  OfferUpdateStatus,
} from './schemas'

export interface MakeListingOfferArgs {
  listingId: string
  offeredPrice: number
  message?: string
}

export interface UpdateListingOfferArgs {
  listingId: string
  offerId: string
  status: OfferUpdateStatus
  offeredPrice?: number
  /** Sent when a buyer accepts a counter, so a changed counter is refused. */
  counterAmount?: number
  message?: string
}

/**
 * Every offer change also changes the listing's `offerSummary` (and DEAL_DONE flips the
 * listing to SOLD), which lives in the marketplace API's cache. Tags cannot cross
 * `createApi` boundaries, so the listing tags are invalidated by hand once the call ends. A
 * refused move usually means the screen is out of date (sold, or the counter changed), so a
 * failure refreshes too.
 */
function refreshListing(
  listingId: string,
  dispatch: (action: unknown) => unknown,
  queryFulfilled: Promise<unknown>,
) {
  queryFulfilled
    // The mutation hook surfaces the error.
    .catch(() => undefined)
    .finally(() => {
      dispatch(
        marketplaceApi.util.invalidateTags([
          { type: 'Listing', id: listingId },
          { type: 'ListingList', id: 'ALL' },
          { type: 'ListingList', id: 'PUBLIC' },
          { type: 'ListingList', id: 'MINE' },
        ]),
      )
    })
}

export const offersApiSlice = offersApi.injectEndpoints({
  endpoints: (build) => ({
    /** Seller (or admin) view of every offer on one listing. 403 for anyone else. */
    getListingOffers: build.query<ListingOffersResponse, string>({
      query: (listingId) => ({ url: OFFER_ENDPOINTS.list(listingId) }),
      providesTags: (_result, _error, listingId) => [{ type: 'OfferList', id: listingId }],
    }),

    /** The caller's own offer on a listing, or null. */
    getMyListingOffer: build.query<ListingOffer | null, string>({
      query: (listingId) => ({ url: OFFER_ENDPOINTS.mine(listingId) }),
      transformResponse: (response: MyOfferResponse) => response.offer ?? null,
      providesTags: (_result, _error, listingId) => [{ type: 'Offer', id: listingId }],
    }),

    /** Make or change the caller's offer (the backend upserts one offer per buyer). */
    makeListingOffer: build.mutation<ListingOffer, MakeListingOfferArgs>({
      query: ({ listingId, offeredPrice, message }) => ({
        url: OFFER_ENDPOINTS.list(listingId),
        method: 'POST',
        body: { offeredPrice, ...(message ? { message } : {}) },
      }),
      transformResponse: (response: OfferMutationResponse) => response.offer,
      invalidatesTags: (_result, _error, { listingId }) => [
        { type: 'Offer', id: listingId },
        { type: 'OfferList', id: listingId },
      ],
      onQueryStarted: ({ listingId }, { dispatch, queryFulfilled }) =>
        refreshListing(listingId, dispatch, queryFulfilled),
    }),

    /** Buyer withdraws; seller accepts, declines or marks the deal done. */
    updateListingOffer: build.mutation<ListingOffer, UpdateListingOfferArgs>({
      query: ({ listingId, offerId, ...body }) => ({
        url: OFFER_ENDPOINTS.detail(listingId, offerId),
        method: 'PATCH',
        body,
      }),
      transformResponse: (response: OfferMutationResponse) => response.offer,
      invalidatesTags: (_result, _error, { listingId }) => [
        { type: 'Offer', id: listingId },
        { type: 'OfferList', id: listingId },
      ],
      onQueryStarted: ({ listingId }, { dispatch, queryFulfilled }) =>
        refreshListing(listingId, dispatch, queryFulfilled),
    }),
  }),
})

export const {
  useGetListingOffersQuery,
  useGetMyListingOfferQuery,
  useMakeListingOfferMutation,
  useUpdateListingOfferMutation,
} = offersApiSlice
