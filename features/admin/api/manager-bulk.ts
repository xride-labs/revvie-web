/**
 * Bulk actions run by club managers and brand managers (not platform admins). Kept separate so the clubs/brand tracks never edit the admin modules.
 *
 * Part of the split of the former single `features/admin/api.ts`. Import hooks from
 * `@/features/admin/api` (the barrel); add new endpoints to the module that owns the
 * domain, or to a new module next to it. See docs/web-redesign/07-foundation-api.md.
 */
import { adminApi } from '@/core/store/api/services'

import { ADMIN_ENDPOINTS } from '../endpoints'
import type { BulkActionRequest, BulkActionResult } from '../schemas'

export const adminManagerBulkApi = adminApi.injectEndpoints({
  endpoints: (build) => ({
    performClubManagerBulkAction: build.mutation<BulkActionResult, BulkActionRequest>({
      query: (request) => ({
        url: ADMIN_ENDPOINTS.clubManagerBulkAction,
        method: 'POST',
        body: request,
      }),
    }),

    performBrandManagerBulkAction: build.mutation<BulkActionResult, BulkActionRequest>({
      query: (request) => ({
        url: ADMIN_ENDPOINTS.brandManagerBulkAction,
        method: 'POST',
        body: request,
      }),
    }),
  }),
})

export const {
  usePerformClubManagerBulkActionMutation,
  usePerformBrandManagerBulkActionMutation,
} = adminManagerBulkApi
