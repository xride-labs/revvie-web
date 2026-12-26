import { z } from 'zod'

import { reportsApi } from '@/core/store/api/services'

/**
 * User-filed reports: `POST /posts/reports` (FeedController.postReports). The backend rejects a
 * second pending report on the same item with 409 DUPLICATE_ENTRY. Admin moderation of these
 * reports lives in the admin API, not here.
 */
export const REPORT_REASONS = [
  { id: 'spam', label: 'Spam or scam' },
  { id: 'harassment', label: 'Harassment or hate' },
  { id: 'inappropriate', label: 'Inappropriate content' },
  { id: 'impersonation', label: 'Pretending to be someone else' },
  { id: 'safety', label: 'Dangerous riding or safety risk' },
  { id: 'other', label: 'Something else' },
] as const

export type ReportReasonId = (typeof REPORT_REASONS)[number]['id']
export type ReportTargetType = 'post' | 'comment' | 'ride' | 'club' | 'listing' | 'user'

/** Mirrors the backend `createReportSchema`. */
export const createReportInputSchema = z.object({
  type: z.enum(['post', 'comment', 'ride', 'club', 'listing', 'user']),
  title: z.string().trim().min(3).max(160),
  description: z
    .string()
    .trim()
    .min(5, 'Add a few more words, or leave this empty')
    .max(2000, 'Keep it under 2,000 characters')
    .optional(),
  reportedItemId: z.string().min(1),
})

export type CreateReportInput = z.infer<typeof createReportInputSchema>

/** Builds the report title from the chosen reason (3..160 chars on the backend). */
export function reportTitle(reason: ReportReasonId, subject: string): string {
  const label = REPORT_REASONS.find((r) => r.id === reason)?.label ?? 'Report'
  return `${label}: ${subject}`.slice(0, 160)
}

export const reportsApiSlice = reportsApi.injectEndpoints({
  endpoints: (build) => ({
    createReport: build.mutation<{ id: string; status: string }, CreateReportInput>({
      query: (body) => ({ url: '/posts/reports', method: 'POST', body }),
      invalidatesTags: [{ type: 'ReportList', id: 'MINE' }],
    }),
  }),
})

export const { useCreateReportMutation } = reportsApiSlice
