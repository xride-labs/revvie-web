/**
 * Admin header search: one query fans out to the existing admin list endpoints
 * (`GET /admin/users|clubs|rides?search=`) so the console search is real. Each group settles
 * on its own, so a failing endpoint shows an inline error for that group only.
 *
 * Not re-exported from the barrel (owned by the foundation); import from this file.
 */
import { adminApi } from '@/core/store/api/services'
import type { SerializedGatewayError } from '@/core/http/errors'
import type { AdminClubRecord, AdminRideRecord, AdminUserRecord } from '@/entities/admin/model'

import { ADMIN_ENDPOINTS } from '../endpoints'

export const ADMIN_SEARCH_LIMIT = 5

export type SearchGroup<T> =
  | { ok: true; items: T[]; total: number }
  | { ok: false; error: SerializedGatewayError }

export interface AdminSearchResult {
  users: SearchGroup<AdminUserRecord>
  clubs: SearchGroup<AdminClubRecord>
  rides: SearchGroup<AdminRideRecord>
}

interface Paged<T> {
  items?: T[]
  pagination?: { total?: number }
}

function toGroup<T>(res: { data?: unknown; error?: unknown }): SearchGroup<T> {
  if (res.error) return { ok: false, error: res.error as SerializedGatewayError }
  const data = (res.data ?? {}) as Paged<T>
  const items = Array.isArray(data.items) ? data.items : []
  return { ok: true, items, total: data.pagination?.total ?? items.length }
}

export const adminSearchApi = adminApi.injectEndpoints({
  endpoints: (build) => ({
    adminGlobalSearch: build.query<AdminSearchResult, string>({
      async queryFn(term, _api, _extra, baseQuery) {
        const params = { search: term, limit: ADMIN_SEARCH_LIMIT, page: 1 }
        const [users, clubs, rides] = await Promise.all([
          baseQuery({ url: ADMIN_ENDPOINTS.users, params }),
          baseQuery({ url: ADMIN_ENDPOINTS.clubs, params }),
          baseQuery({ url: ADMIN_ENDPOINTS.rides, params }),
        ])
        return {
          data: {
            users: toGroup<AdminUserRecord>(users),
            clubs: toGroup<AdminClubRecord>(clubs),
            rides: toGroup<AdminRideRecord>(rides),
          },
        }
      },
      providesTags: [
        { type: 'AdminUser', id: 'LIST' },
        { type: 'AdminClub', id: 'LIST' },
        { type: 'AdminRide', id: 'LIST' },
      ],
      keepUnusedDataFor: 30,
    }),
  }),
})

export const { useAdminGlobalSearchQuery } = adminSearchApi
