import 'server-only'

import { cache } from 'react'
import { z } from 'zod'

import { gatewayRequest } from '@/core/http/gateway'

/**
 * Public, unauthenticated previews for share links (backend `routes/public/public.routes.ts`).
 * Only rides, listings and clubs have a public endpoint; rider profiles (`/users/:id/public`)
 * and invites need a session, so those share pages stay generic. Every fetcher returns null
 * (never throws) when the item is missing, private or the API is unreachable: the page then
 * shows generic copy and still deep-links into the app.
 */

const REVALIDATE_SECONDS = 60

async function fetchPublic<T extends z.ZodType>(
  path: string,
  schema: T,
): Promise<z.infer<T> | null> {
  try {
    return (await gatewayRequest({
      path,
      schema,
      cache: 'force-cache',
      next: { revalidate: REVALIDATE_SECONDS },
    })) as z.infer<T>
  } catch {
    return null
  }
}

const nullableString = z
  .string()
  .nullish()
  .transform((v) => v ?? null)

export const ridePreviewSchema = z.object({
  id: z.string(),
  title: z.string(),
  startLocation: nullableString,
  scheduledAt: nullableString,
  bannerImage: nullableString,
  participantCount: z.number().int().nonnegative().default(0),
  status: z.string().nullish(),
})
export type RidePreview = z.infer<typeof ridePreviewSchema>

export const listingPreviewSchema = z.object({
  id: z.string(),
  title: z.string(),
  price: z.number(),
  currency: z.string().default('INR'),
  condition: nullableString,
  category: nullableString,
  images: z.array(z.string()).default([]),
  locationLabel: nullableString,
  status: z.string().nullish(),
  seller: z.object({ name: nullableString }).nullish(),
})
export type ListingPreview = z.infer<typeof listingPreviewSchema>

export const clubPreviewSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: nullableString,
  image: nullableString,
  location: nullableString,
  memberCount: z.number().int().nonnegative().default(0),
})
export type ClubPreview = z.infer<typeof clubPreviewSchema>

const safeId = (id: string) => encodeURIComponent(id)

export const getRidePreview = cache((id: string) =>
  fetchPublic(`/public/rides/${safeId(id)}`, ridePreviewSchema),
)

export const getListingPreview = cache((id: string) =>
  fetchPublic(`/public/marketplace/${safeId(id)}`, listingPreviewSchema),
)

export const getClubPreview = cache((id: string) =>
  fetchPublic(`/public/clubs/${safeId(id)}`, clubPreviewSchema),
)
