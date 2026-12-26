import { z } from 'zod'

import { reportsApi } from '@/core/store/api/services'

/**
 * Report a marketplace listing to the moderation queue. The backend has one user-report
 * route for every content type, mounted with the feed router: `POST /posts/reports`
 * (`createReportSchema`: type, title 3-160, description 5-2000 optional, reportedItemId).
 * A second pending report on the same item by the same user answers 409.
 * Admins see the result in /admin/reports.
 */
export const LISTING_REPORT_ENDPOINT = '/posts/reports'

export const LISTING_REPORT_REASONS = [
  'Prohibited item',
  'Suspected scam or fraud',
  'Wrong category or price',
  'Spam or misleading',
  'Something else',
] as const

export type ListingReportReason = (typeof LISTING_REPORT_REASONS)[number]

export const listingReportInputSchema = z.object({
  listingId: z.string().min(1),
  reason: z.enum(LISTING_REPORT_REASONS),
  details: z
    .string()
    .trim()
    .max(2000, 'Keep the details under 2000 characters')
    .refine((value) => value.length === 0 || value.length >= 5, {
      message: 'Add at least 5 characters, or leave it empty',
    })
    .optional(),
})

export type ListingReportInput = z.infer<typeof listingReportInputSchema>

export interface ListingReportResult {
  id: string
  status: string
}

export const listingReportsApiSlice = reportsApi.injectEndpoints({
  endpoints: (build) => ({
    reportMarketplaceListing: build.mutation<ListingReportResult, ListingReportInput>({
      query: ({ listingId, reason, details }) => ({
        url: LISTING_REPORT_ENDPOINT,
        method: 'POST',
        body: {
          type: 'listing',
          title: reason,
          ...(details ? { description: details } : {}),
          reportedItemId: listingId,
          reportedItemType: 'listing',
        },
      }),
      invalidatesTags: [{ type: 'ReportList', id: 'MINE' }],
    }),
  }),
})

export const { useReportMarketplaceListingMutation } = listingReportsApiSlice
