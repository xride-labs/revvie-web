import { userApi } from '@/core/store/api/services'

import { riderProfileSchema, type RiderProfile } from './schemas'

/**
 * Correctly-typed public profile. Injected into `userApi` so it shares the `Profile` tags that
 * `useFollowUserMutation` / `useUnfollowUserMutation` invalidate: following someone refetches
 * their real follower count. The frozen `getPublicProfile` hook is left untouched.
 */
export const riderProfileApiSlice = userApi.injectEndpoints({
  endpoints: (build) => ({
    getRiderProfile: build.query<RiderProfile, string>({
      query: (userId) => ({ url: `/users/${encodeURIComponent(userId)}/public` }),
      transformResponse: (raw: unknown) => riderProfileSchema.parse(raw),
      providesTags: (_r, _e, userId) => [{ type: 'Profile', id: userId }],
    }),
  }),
})

export const { useGetRiderProfileQuery } = riderProfileApiSlice
