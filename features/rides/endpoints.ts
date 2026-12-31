/**
 * Every backend path this feature touches.
 *
 * IMPORTANT: `RIDE_ENDPOINTS.list` is `/rides`, `.mine` is `/rides/mine`. The previous
 * client (`lib/server/rides/index.ts`) called `/rides/upcoming`, `/rides/my` and
 * `/rides/past` — none of which exist on the backend (verified: `grep router.get
 * backend/src/routes/ride/ride.routes.ts` lists only `/mine`, `/`, `/:id`, ...). Every
 * call through the old client returned a 400 "Validation failed for params" and the rides
 * list page has been rendering empty/error state since it was written.
 */
export const RIDE_ENDPOINTS = {
  list: '/rides',
  mine: '/rides/mine',
  detail: (rideId: string) => `/rides/${rideId}`,
  join: (rideId: string) => `/rides/${rideId}/join`,
  leave: (rideId: string) => `/rides/${rideId}/leave`,
  /** PATCH `{ status: ACCEPTED | DECLINED | CANCELLED }`. Creator or admin only. */
  participant: (rideId: string, userId: string) =>
    `/rides/${rideId}/participants/${userId}`,
  /** POST `{ role: MARSHAL | SWEEP | RIDER | null }`. Creator or current lead only. */
  participantRole: (rideId: string, userId: string) =>
    `/rides/${rideId}/participants/${userId}/role`,
  /** POST `{ userIds, message? }`. Creator (or staff) only, PLANNED rides only. */
  invite: (rideId: string) => `/rides/${rideId}/invite`,
  /** POST `{ accept }`. The invited rider only. */
  inviteRespond: (rideId: string) => `/rides/${rideId}/invite/respond`,
  /** POST `{ userId | null }`. Creator only; target must be the creator or a confirmed rider. */
  lead: (rideId: string) => `/rides/${rideId}/lead`,
  /** Post-ride summary. Creator or participants only. */
  stats: (rideId: string) => `/rides/${rideId}/stats`,
  /** GPX 1.1 file (Pro only, needs recorded tracking data). Not JSON. */
  gpx: (rideId: string) => `/rides/${rideId}/export.gpx`,
} as const
