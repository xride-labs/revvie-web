import { z } from 'zod'

/**
 * `GET /users/:id/public` (backend src/routes/user/public.routes.ts). Note the payload is the
 * profile itself, NOT `{ user }`: the old `useGetPublicProfileQuery` typed it as `{ user }`, so
 * every other-rider profile rendered "not found". Privacy is applied server-side: hidden
 * sections come back empty/zeroed, and a restricted profile has `restricted: true`.
 */
export const riderProfileSchema = z.object({
  id: z.string(),
  name: z.string().nullable().default(null),
  username: z.string().nullable().default(null),
  avatar: z.string().nullable().default(null),
  coverImage: z.string().nullable().default(null),
  bio: z.string().nullable().default(null),
  location: z.string().nullable().default(null),
  level: z.number().nullable().optional(),
  levelTitle: z.string().nullable().optional(),
  joinedAt: z.string().nullable().default(null),
  isOwnProfile: z.boolean().default(false),
  restricted: z.boolean().default(false),
  followerCount: z.number().int().default(0),
  followingCount: z.number().int().default(0),
  isFollowing: z.boolean().default(false),
  stats: z
    .object({
      totalRides: z.number().default(0),
      totalDistance: z.number().default(0),
      clubsJoined: z.number().default(0),
      badgesEarned: z.number().default(0),
    })
    .default({ totalRides: 0, totalDistance: 0, clubsJoined: 0, badgesEarned: 0 }),
  badges: z
    .array(
      z.object({
        id: z.string(),
        title: z.string(),
        icon: z.string().nullable().optional(),
        category: z.string().nullable().optional(),
      }),
    )
    .default([]),
  bikes: z
    .array(
      z.object({
        id: z.string(),
        make: z.string(),
        model: z.string(),
        year: z.number().nullable().optional(),
        type: z.string().nullable().optional(),
        isPrimary: z.boolean().optional(),
      }),
    )
    .default([]),
  recentRides: z
    .array(
      z.object({
        id: z.string(),
        title: z.string(),
        date: z.string(),
        distance: z.number().default(0),
        participants: z.number().int().default(0),
      }),
    )
    .default([]),
})

export type RiderProfile = z.infer<typeof riderProfileSchema>
