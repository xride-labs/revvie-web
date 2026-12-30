import { z } from 'zod'

/**
 * The slice of `GET /api/public/events` the marketing home needs (backend
 * `src/routes/public/public.routes.ts`, PUBLIC + upcoming + not cancelled only). The route
 * returns more (ticket tiers, creator, counts); only what the teaser renders is validated so a
 * new backend field never blanks the section.
 */
export const publicEventSummarySchema = z.object({
  id: z.string(),
  title: z.string(),
  scheduledAt: z.string(),
  location: z.string().nullable().optional(),
  category: z.string().nullable().optional(),
  club: z
    .object({
      id: z.string(),
      name: z.string(),
    })
    .nullable()
    .optional(),
})

export const publicEventsResponseSchema = z.object({
  events: z.array(publicEventSummarySchema),
  total: z.number().optional(),
})

export type PublicEventSummary = z.infer<typeof publicEventSummarySchema>
export type PublicEventsResponse = z.infer<typeof publicEventsResponseSchema>

/**
 * The slice of `GET /api/public/marketplace` the teaser renders (ACTIVE, non club-only
 * listings, featured first). Kept local so this module does not reach into features/marketplace.
 */
export const publicListingSummarySchema = z.object({
  id: z.string(),
  title: z.string(),
  price: z.number(),
  currency: z.string(),
  condition: z.string().nullable().optional(),
  images: z.array(z.string()).default([]),
  locationLabel: z.string().nullable().optional(),
  /** A running paid boost: it is labelled "Sponsored". */
  featured: z.boolean().optional(),
  createdAt: z.string().optional(),
})

export const publicListingsSummaryResponseSchema = z.object({
  listings: z.array(publicListingSummarySchema),
})

export type PublicListingSummary = z.infer<typeof publicListingSummarySchema>
