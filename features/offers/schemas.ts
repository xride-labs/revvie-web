import { z } from 'zod'

/**
 * Offer shapes, transcribed from the backend handlers (`marketplace.routes.ts`) and the
 * Prisma `ListingOffer` model. `offeredPrice` is nullable in Prisma (an INTERESTED row has
 * no price), so it is nullable here too.
 */

/** Prisma `ListingOfferStatus`, in lifecycle order. */
export const offerStatusSchema = z.enum([
  'INTERESTED',
  'OFFER_MADE',
  'NEGOTIATING',
  'ACCEPTED',
  'DEAL_DONE',
  'REJECTED',
  'WITHDRAWN',
  'EXPIRED',
])

export const offerBuyerSchema = z.object({
  id: z.string(),
  name: z.string().nullable(),
  username: z.string().nullable().optional(),
  avatar: z.string().nullable().optional(),
})

export const listingOfferSchema = z.object({
  id: z.string(),
  listingId: z.string(),
  buyerId: z.string(),
  status: offerStatusSchema,
  originalPrice: z.number().nullable().optional(),
  offeredPrice: z.number().nullable(),
  /** The seller's answer, kept apart from the buyer's figure. */
  counterAmount: z.number().nullable().optional(),
  message: z.string().nullable().optional(),
  lastMessageAt: z.string().nullable().optional(),
  createdAt: z.string(),
  updatedAt: z.string().optional(),
  /** Attached by the seller list and by POST/PATCH responses; absent on `/offers/my`. */
  buyer: offerBuyerSchema.optional(),
})

/** `GET /marketplace/:id/offers` (seller/admin only; 403 for anyone else). */
export const listingOffersResponseSchema = z.object({
  listing: z.object({ id: z.string(), title: z.string(), sellerId: z.string() }),
  offers: z.array(listingOfferSchema),
  summary: z.object({
    totalOffers: z.number().int(),
    highestOffer: z.number().nullable(),
  }),
})

/** `GET /marketplace/:id/offers/my`. The backend sends `{ offer: null }` when there is none. */
export const myOfferResponseSchema = z.object({
  offer: listingOfferSchema.nullable(),
})

/** `POST /marketplace/:id/offers` and `PATCH /marketplace/:id/offers/:offerId`. */
export const offerMutationResponseSchema = z.object({
  offer: listingOfferSchema,
})

/** Mirrors the backend `createListingOfferSchema`. */
export const makeOfferInputSchema = z.object({
  offeredPrice: z.number().positive('Enter an amount above zero'),
  message: z.string().trim().max(1000, 'Keep the message under 1000 characters').optional(),
})

/** Statuses a PATCH may set (backend `updateListingOfferSchema`). */
export const offerUpdateStatusSchema = z.enum([
  'NEGOTIATING',
  'ACCEPTED',
  'DEAL_DONE',
  'REJECTED',
  'WITHDRAWN',
  'EXPIRED',
])

/**
 * The per-viewer fields `GET /marketplace/:id` adds on top of the listing. The shared
 * `entities/listing/model.ts` predates them (it types `highestOffer` as an offer object; the
 * backend sends a number, and it has no `isWishlisted`), so the console reads them through
 * this schema instead of widening the frozen entity type.
 */
export const listingViewerStateSchema = z.object({
  sellerId: z.string(),
  isWishlisted: z.boolean().optional().default(false),
  offerSummary: z
    .object({
      totalOffers: z.number().int(),
      activeOffers: z.number().int(),
      highestOffer: z.number().nullable(),
      myOffer: listingOfferSchema.nullable(),
      interestCount: z.number().int(),
    })
    .optional(),
})

export type OfferStatus = z.infer<typeof offerStatusSchema>
export type OfferUpdateStatus = z.infer<typeof offerUpdateStatusSchema>
export type ListingOffer = z.infer<typeof listingOfferSchema>
export type ListingOffersResponse = z.infer<typeof listingOffersResponseSchema>
export type MyOfferResponse = z.infer<typeof myOfferResponseSchema>
export type OfferMutationResponse = z.infer<typeof offerMutationResponseSchema>
export type MakeOfferInput = z.infer<typeof makeOfferInputSchema>
export type ListingViewerState = z.infer<typeof listingViewerStateSchema>
