import { ridesApi } from '@/core/store/api/services'
import type { Ride } from '@/entities/ride/model'

import { RIDE_ENDPOINTS } from './endpoints'
import type {
  CreateRideInput,
  InviteRidersInput,
  MyRidesParams,
  MyRidesResponse,
  ParticipantDecision,
  RideDetailResponse,
  RideParticipantRole,
  RideStatsResponse,
  RideListParams,
  RidesListResponse,
  UpdateRideInput,
} from './schemas'

export const ridesApiSlice = ridesApi.injectEndpoints({
  endpoints: (build) => ({
    listRides: build.query<RidesListResponse, Partial<RideListParams> | void>({
      query: (params) => ({
        url: RIDE_ENDPOINTS.list,
        params: { page: 1, limit: 20, ...params },
      }),
      providesTags: [{ type: 'RideList', id: 'ALL' }],
    }),

    /**
     * `GET /rides/mine`: rides the signed-in user created or rode on as a confirmed rider. The
     * backend defaults to COMPLETED only, so pass `'all'` or `{ status: 'all' }` for every status.
     * Page size defaults to 12 server-side, max 50.
     */
    getMyRides: build.query<MyRidesResponse, 'all' | MyRidesParams | void>({
      query: (arg) => {
        const params: MyRidesParams = typeof arg === 'string' ? { status: arg } : (arg ?? {})
        return {
          url: RIDE_ENDPOINTS.mine,
          params: {
            ...(params.status ? { status: params.status } : {}),
            ...(params.page ? { page: params.page } : {}),
            ...(params.limit ? { limit: params.limit } : {}),
          },
        }
      },
      providesTags: [{ type: 'RideList', id: 'MINE' }],
    }),

    getRide: build.query<RideDetailResponse, string>({
      query: (rideId) => ({ url: RIDE_ENDPOINTS.detail(rideId) }),
      providesTags: (_result, _error, rideId) => [{ type: 'Ride', id: rideId }],
    }),

    createRide: build.mutation<{ ride: Ride }, CreateRideInput>({
      query: (body) => ({ url: RIDE_ENDPOINTS.list, method: 'POST', body }),
      invalidatesTags: [
        { type: 'RideList', id: 'ALL' },
        { type: 'RideList', id: 'MINE' },
      ],
    }),

    updateRide: build.mutation<{ ride: Ride }, { rideId: string; data: UpdateRideInput }>(
      {
        query: ({ rideId, data }) => ({
          url: RIDE_ENDPOINTS.detail(rideId),
          method: 'PATCH',
          body: data,
        }),
        invalidatesTags: (_result, _error, { rideId }) => [
          { type: 'Ride', id: rideId },
          { type: 'RideList', id: 'ALL' },
          { type: 'RideList', id: 'MINE' },
        ],
      },
    ),

    deleteRide: build.mutation<void, string>({
      query: (rideId) => ({ url: RIDE_ENDPOINTS.detail(rideId), method: 'DELETE' }),
      invalidatesTags: (_result, _error, rideId) => [
        { type: 'Ride', id: rideId },
        { type: 'RideList', id: 'ALL' },
        { type: 'RideList', id: 'MINE' },
      ],
    }),

    joinRide: build.mutation<unknown, string>({
      query: (rideId) => ({ url: RIDE_ENDPOINTS.join(rideId), method: 'POST' }),
      invalidatesTags: (_result, _error, rideId) => [{ type: 'Ride', id: rideId }],
    }),

    leaveRide: build.mutation<void, string>({
      query: (rideId) => ({ url: RIDE_ENDPOINTS.leave(rideId), method: 'DELETE' }),
      invalidatesTags: (_result, _error, rideId) => [
        { type: 'Ride', id: rideId },
        { type: 'RideList', id: 'MINE' },
      ],
    }),

    /** The invited rider's answer. */
    respondToRideInvite: build.mutation<unknown, { rideId: string; accept: boolean }>({
      query: ({ rideId, accept }) => ({
        url: RIDE_ENDPOINTS.inviteRespond(rideId),
        method: 'POST',
        body: { accept },
      }),
      invalidatesTags: (_result, _error, { rideId }) => [
        { type: 'Ride', id: rideId },
        { type: 'RideList', id: 'MINE' },
      ],
    }),

    // ── Organiser tools ─────────────────────────────────────────────────────

    /** Approve / decline a join request, or remove a rider (CANCELLED). */
    updateRideParticipantStatus: build.mutation<
      unknown,
      { rideId: string; userId: string; status: ParticipantDecision }
    >({
      query: ({ rideId, userId, status }) => ({
        url: RIDE_ENDPOINTS.participant(rideId, userId),
        method: 'PATCH',
        body: { status },
      }),
      invalidatesTags: (_result, _error, { rideId }) => [{ type: 'Ride', id: rideId }],
    }),

    /** Marshal / sweep / plain rider (null). */
    setRideParticipantRole: build.mutation<
      unknown,
      { rideId: string; userId: string; role: RideParticipantRole | null }
    >({
      query: ({ rideId, userId, role }) => ({
        url: RIDE_ENDPOINTS.participantRole(rideId, userId),
        method: 'POST',
        body: { role },
      }),
      invalidatesTags: (_result, _error, { rideId }) => [{ type: 'Ride', id: rideId }],
    }),

    /** Assign the ride lead, or clear it (null = the organiser leads). */
    setRideLead: build.mutation<unknown, { rideId: string; userId: string | null }>({
      query: ({ rideId, userId }) => ({
        url: RIDE_ENDPOINTS.lead(rideId),
        method: 'POST',
        body: { userId },
      }),
      invalidatesTags: (_result, _error, { rideId }) => [{ type: 'Ride', id: rideId }],
    }),

    inviteRiders: build.mutation<
      { invitations: unknown[]; notificationsSent: number },
      { rideId: string } & InviteRidersInput
    >({
      query: ({ rideId, ...body }) => ({
        url: RIDE_ENDPOINTS.invite(rideId),
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { rideId }) => [{ type: 'Ride', id: rideId }],
    }),

    getRideStats: build.query<RideStatsResponse, string>({
      query: (rideId) => ({ url: RIDE_ENDPOINTS.stats(rideId) }),
      providesTags: (_result, _error, rideId) => [{ type: 'Ride', id: `${rideId}:stats` }],
    }),
  }),
})

export const {
  useListRidesQuery,
  useGetMyRidesQuery,
  useGetRideQuery,
  useCreateRideMutation,
  useUpdateRideMutation,
  useDeleteRideMutation,
  useJoinRideMutation,
  useLeaveRideMutation,
  useRespondToRideInviteMutation,
  useUpdateRideParticipantStatusMutation,
  useSetRideParticipantRoleMutation,
  useSetRideLeadMutation,
  useInviteRidersMutation,
  useGetRideStatsQuery,
} = ridesApiSlice
