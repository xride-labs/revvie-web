import { userApi } from '@/core/store/api/services'

/**
 * Rider lookup for pickers (ride invites, expense splits): `GET /users?search=`.
 * The backend matches name/username (email only for staff) and, for non-staff callers, only
 * returns riders who are discoverable. Response: `{ items, pagination }`.
 *
 * Lives in its own module because `features/user` hook signatures are frozen for the
 * redesign (07 §5). Endpoint name is prefixed to avoid collisions on the shared `userApi`.
 */
export interface PickerRider {
  id: string
  name: string | null
  username: string | null
  avatar: string | null
}

interface UserSearchResponse {
  items: PickerRider[]
  pagination: { page: number; limit: number; total: number; totalPages: number }
}

export const riderPickerApi = userApi.injectEndpoints({
  endpoints: (build) => ({
    riderPickerSearch: build.query<UserSearchResponse, { search: string; limit?: number }>({
      query: ({ search, limit = 8 }) => ({
        url: '/users',
        params: { search, limit, page: 1 },
      }),
      keepUnusedDataFor: 60,
    }),
  }),
})

export const { useRiderPickerSearchQuery } = riderPickerApi
