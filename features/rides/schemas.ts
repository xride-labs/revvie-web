import { z } from 'zod'

import { paginationSchema } from '@/entities/shared/model'
import {
  rideDetailsSchema,
  rideParticipantSchema,
  rideParticipantStatusSchema,
  rideSchema,
  rideStatusSchema,
} from '@/entities/ride/model'

/**
 * `GET /rides` returns the ride list bare — `{ items, pagination }`, no per-item wrapper.
 */
export const ridesListResponseSchema = z.object({
  items: z.array(rideSchema),
  pagination: paginationSchema,
})

/**
 * `GET /rides/:id` — confirmed against `backend/src/routes/ride/ride.routes.ts`:
 * `ApiResponse.success(res, { ride, participantStatus, pendingRequestCount })`.
 *
 * An earlier pass here claimed this returned the ride bare, "unwrapped". That was wrong —
 * a verification bug (`j.data.ride ?? j.data` silently picked the nested object either
 * way, so the check couldn't tell wrapped from unwrapped) — caught only once a fixture-
 * backed contract test (schemas.test.ts) started failing on a genuinely missing field.
 */
export const rideDetailResponseSchema = z.object({
  ride: rideDetailsSchema,
  participantStatus: rideParticipantStatusSchema.nullable(),
  pendingRequestCount: z.number().int().default(0),
})

/**
 * `GET /rides/mine` returns a deliberately different, trimmed shape — see the backend's
 * own comment on the route: "the per-ride RideSummary snapshot ... so the mobile profile
 * carousel can render a map preview + distance/time/score without a second fetch." It is
 * NOT the same entity as `rideSchema`; modelling it as one would silently mask that most
 * fields (`creator`, `description`, `images`, ...) are absent here.
 */
export const rideSummarySchema = z.object({
  id: z.string(),
  title: z.string(),
  status: rideStatusSchema,
  startLocation: z.string(),
  endLocation: z.string().nullable().default(null),
  startLat: z.number().nullable().default(null),
  startLng: z.number().nullable().default(null),
  endLat: z.number().nullable().default(null),
  endLng: z.number().nullable().default(null),
  scheduledAt: z.string(),
  endedAt: z.string().nullable().default(null),
  keepPermanently: z.boolean().default(false),
  waypoints: z.unknown().nullable().default(null),
  trackingData: z.unknown().nullable().default(null),
  /** Distance/time/score snapshot — shape still moving, kept loose. */
  summary: z.unknown().nullable().default(null),
  createdAt: z.string(),
  /** The organiser; the list also holds rides you only rode on. */
  creatorId: z.string().optional(),
  creator: z.object({ name: z.string().nullable() }).passthrough().optional(),
})

export const myRidesResponseSchema = z.object({
  items: z.array(rideSummarySchema),
  pagination: paginationSchema,
})

// ── Inputs ───────────────────────────────────────────────────────────────────

export const rideListParamsSchema = z.object({
  page: z.number().int().positive().default(1),
  limit: z.number().int().positive().max(100).default(20),
  status: rideStatusSchema.optional(),
  search: z.string().optional(),
})

/** `POST /rides` / `PATCH /rides/:id` — verified against the backend's `createRideSchema`
 *  in `src/validators/schemas.ts` directly. No `clubId` — a ride cannot be scoped to a
 *  club at creation time on this backend (the field silently no-ops if sent, since zod
 *  strips unrecognized keys); also no `terrain`/`isPrivate`/`requiresApproval`, despite
 *  the create-ride page having form fields for them before this fix. */
export const createRideInputSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000).optional(),
  startLocation: z.string().trim().min(1).max(500),
  endLocation: z.string().trim().max(500).optional(),
  experienceLevel: z.string().trim().max(50).optional(),
  xpRequired: z.number().int().min(0).optional(),
  pace: z.string().trim().max(50).optional(),
  distance: z.number().positive().optional(),
  duration: z.number().int().positive().optional(),
  scheduledAt: z.string().optional(),
  keepPermanently: z.boolean().default(false),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  startLat: z.number().min(-90).max(90).optional(),
  startLng: z.number().min(-180).max(180).optional(),
  endLat: z.number().min(-90).max(90).optional(),
  endLng: z.number().min(-180).max(180).optional(),
  waypoints: z
    .array(
      z.object({
        latitude: z.number().min(-90).max(90),
        longitude: z.number().min(-180).max(180),
        name: z.string().max(500).optional(),
        address: z.string().max(500).optional(),
      }),
    )
    .max(10)
    .optional(),
  routeData: z.union([z.string(), z.record(z.string(), z.any()), z.array(z.any())]).optional(),
  maxParticipants: z.number().int().positive().max(1000).optional(),
  friendGroupId: z.string().optional(),
  image: z.string().optional(),
  /** Omit to use the organiser's default ride privacy (backend `ridePrivacyToLevel`). */
  privacyLevel: z.enum(['PUBLIC', 'FRIENDS_ONLY', 'INCOGNITO']).optional(),
})

/** `PATCH /rides/:id`. `null` takes an optional part of the plan off. */
export const updateRideInputSchema = createRideInputSchema.partial().extend({
  endLocation: createRideInputSchema.shape.endLocation.nullable(),
  endLat: createRideInputSchema.shape.endLat.nullable(),
  endLng: createRideInputSchema.shape.endLng.nullable(),
  distance: createRideInputSchema.shape.distance.nullable(),
  duration: createRideInputSchema.shape.duration.nullable(),
})

/** `GET /rides/mine` query. `status: 'all'` lifts the backend's COMPLETED-only default. */
export interface MyRidesParams {
  status?: 'all' | z.infer<typeof rideStatusSchema>
  page?: number
  limit?: number
}

// ── Organiser tools ──────────────────────────────────────────────────────────

/**
 * Ride-day role on a participant row (`RideParticipant.role`, a plain string column on the
 * backend). `null` = plain rider. `RIDER` is accepted on write and clears the role.
 */
export const rideParticipantRoleSchema = z.enum(['MARSHAL', 'SWEEP'])
export type RideParticipantRole = z.infer<typeof rideParticipantRoleSchema>

/**
 * `GET /rides/:id` also sends `leadUserId` / `lead` on the ride and `role` on each
 * participant (the shared entity schema in `entities/ride/model.ts` predates both). These
 * extensions are typed here so the organiser tools can read them without editing the shared
 * entity.
 */
export const rideDetailWithCrewSchema = rideDetailsSchema.extend({
  leadUserId: z.string().nullable().default(null),
  participants: z
    .array(
      rideParticipantSchema.extend({
        role: rideParticipantRoleSchema.nullable().catch(null).default(null),
      }),
    )
    .default([]),
})
export type RideDetailWithCrew = z.infer<typeof rideDetailWithCrewSchema>
export type RideCrewMember = RideDetailWithCrew['participants'][number]

export type ParticipantDecision = 'ACCEPTED' | 'DECLINED' | 'CANCELLED'

export interface InviteRidersInput {
  userIds: string[]
  message?: string
}

/**
 * `GET /rides/:id/stats` (backend `RideController.getByIdStats`). `summary` is computed from
 * the recorded tracking data and is all zeros when nothing was recorded; `rideSummary` is the
 * end-of-ride snapshot and is null for rides that never ended through the app.
 */
export const rideStatsResponseSchema = z.object({
  ride: z.object({
    id: z.string(),
    title: z.string(),
    status: rideStatusSchema,
    scheduledAt: z.string().nullable().default(null),
    endedAt: z.string().nullable().default(null),
    effectiveDurationSec: z.number().nullable().default(null),
    endedReason: z.string().nullable().default(null),
  }),
  trackingData: z
    .object({ routeGeoJson: z.string().nullable().optional() })
    .passthrough()
    .nullable()
    .default(null),
  breaks: z.array(z.unknown()).default([]),
  detours: z.array(z.unknown()).default([]),
  summary: z.object({
    totalTimeMin: z.number(),
    rideTimeMin: z.number(),
    totalBreakMin: z.number(),
    totalDistanceKm: z.number(),
    maxSpeedKmh: z.number(),
    avgSpeedKmh: z.number(),
    elevationGainM: z.number().nullable(),
    breakCount: z.number().int(),
    detourCount: z.number().int(),
  }),
  rideSummary: z
    .object({
      totalDistanceKm: z.number(),
      totalDurationSec: z.number(),
      movingTimeSec: z.number(),
      idleTimeSec: z.number(),
      avgSpeedKmh: z.number(),
      maxSpeedKmh: z.number(),
      elevationGainM: z.number().nullable(),
      breakCount: z.number().int(),
      detourCount: z.number().int(),
      score: z.number(),
      badges: z.array(z.string()).default([]),
    })
    .passthrough()
    .nullable()
    .default(null),
})
export type RideStatsResponse = z.infer<typeof rideStatsResponseSchema>

export type RidesListResponse = z.infer<typeof ridesListResponseSchema>
export type RideDetailResponse = z.infer<typeof rideDetailResponseSchema>
export type MyRidesResponse = z.infer<typeof myRidesResponseSchema>
export type RideSummary = z.infer<typeof rideSummarySchema>
export type RideListParams = z.infer<typeof rideListParamsSchema>
export type CreateRideInput = z.infer<typeof createRideInputSchema>
export type UpdateRideInput = z.infer<typeof updateRideInputSchema>
