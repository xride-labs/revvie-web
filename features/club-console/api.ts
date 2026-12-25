import type { z } from 'zod'

import { clubsApi } from '@/core/store/api/services'

import { CLUB_CONSOLE_ENDPOINTS as E } from './endpoints'
import {
  clubAnalyticsReportSchema,
  clubGroupMembersSchema,
  clubGroupRequestsSchema,
  clubGroupsPageSchema,
  clubJoinRequestsSchema,
  clubListingsPageSchema,
  clubMembersPageSchema,
  clubPermissionListSchema,
  clubRidesPageSchema,
  clubRoleListSchema,
  discoverClubsPageSchema,
  moderationLogSchema,
  myClubsPageSchema,
  type AnalyticsPeriod,
  type ClubAnalyticsReport,
  type ClubGroup,
  type ClubGroupMembers,
  type ClubGroupRequest,
  type ClubGroupsPage,
  type ClubJoinRequestRow,
  type ClubListingsPage,
  type ClubMembersPage,
  type ClubPermissionRecord,
  type ClubRideStatus,
  type ClubRidesPage,
  type ClubRoleRecord,
  type CreateClubGroupInput,
  type DiscoverClubsPage,
  type JoinRequestStatusFilter,
  type ModerationLogEntry,
  type MyClubsPage,
  type UpdateClubGroupInput,
} from './schemas'

/**
 * Club console endpoints, injected on the shared `clubsApi` so they share its cache and
 * tags with `features/clubs` (whose mutations already invalidate `Club`/`ClubMember`/
 * `ClubList`). Responses are parsed with the zod contracts in `schemas.ts`; a contract
 * drift surfaces as a query error (ErrorState) instead of a screen of `undefined`.
 *
 * Tag ids: `Club:<clubId>` for club-scoped reads, `Club:groups-<clubId>` for the group
 * list, `Club:group-<groupId>` for one group's members and requests.
 */
const parseWith =
  <S extends z.ZodType>(schema: S) =>
  (raw: unknown): z.infer<S> =>
    schema.parse(raw)

const groupsTag = (clubId: string) => ({ type: 'Club' as const, id: `groups-${clubId}` })
const groupTag = (groupId: string) => ({ type: 'Club' as const, id: `group-${groupId}` })

export const clubConsoleApi = clubsApi.injectEndpoints({
  endpoints: (build) => ({
    getConsoleMyClubs: build.query<MyClubsPage, { page?: number; search?: string }>({
      query: ({ page = 1, search }) => ({
        url: E.myClubs,
        params: { page, limit: 20, search: search || undefined },
      }),
      transformResponse: parseWith(myClubsPageSchema),
      providesTags: [{ type: 'ClubList', id: 'MINE' }],
    }),

    getConsoleDiscoverClubs: build.query<
      DiscoverClubsPage,
      { page?: number; search?: string }
    >({
      query: ({ page = 1, search }) => ({
        url: E.discover,
        params: { page, limit: 20, search: search || undefined },
      }),
      transformResponse: parseWith(discoverClubsPageSchema),
      providesTags: [{ type: 'ClubList', id: 'DISCOVER' }],
    }),

    getClubMembersPage: build.query<ClubMembersPage, { clubId: string; page?: number }>({
      query: ({ clubId, page = 1 }) => ({ url: E.members(clubId), params: { page } }),
      transformResponse: parseWith(clubMembersPageSchema),
      providesTags: (_r, _e, { clubId }) => [{ type: 'ClubMember', id: clubId }],
    }),

    getClubJoinRequests: build.query<
      ClubJoinRequestRow[],
      { clubId: string; status?: JoinRequestStatusFilter }
    >({
      query: ({ clubId, status = 'PENDING' }) => ({
        url: E.requests(clubId),
        params: { status },
      }),
      transformResponse: (raw: unknown) => clubJoinRequestsSchema.parse(raw).requests,
      providesTags: (_r, _e, { clubId }) => [{ type: 'ClubMember', id: clubId }],
    }),

    getClubRoleList: build.query<ClubRoleRecord[], string>({
      query: (clubId) => ({ url: E.roles(clubId) }),
      transformResponse: (raw: unknown) => clubRoleListSchema.parse(raw).roles,
      providesTags: (_r, _e, clubId) => [{ type: 'Club', id: clubId }],
    }),

    getClubPermissionList: build.query<ClubPermissionRecord[], string>({
      query: (clubId) => ({ url: E.permissions(clubId) }),
      transformResponse: (raw: unknown) =>
        clubPermissionListSchema.parse(raw).permissions,
    }),

    getClubRidesPage: build.query<
      ClubRidesPage,
      { clubId: string; page?: number; status?: ClubRideStatus; search?: string }
    >({
      query: ({ clubId, page = 1, status, search }) => ({
        url: E.rides(clubId),
        params: { page, limit: 20, status, search: search || undefined },
      }),
      transformResponse: parseWith(clubRidesPageSchema),
      providesTags: (_r, _e, { clubId }) => [{ type: 'Club', id: clubId }],
    }),

    getClubAnalyticsReport: build.query<
      ClubAnalyticsReport,
      { clubId: string; period: AnalyticsPeriod }
    >({
      query: ({ clubId, period }) => ({ url: E.analytics(clubId), params: { period } }),
      transformResponse: parseWith(clubAnalyticsReportSchema),
      providesTags: (_r, _e, { clubId }) => [{ type: 'Club', id: clubId }],
    }),

    getClubModerationLog: build.query<ModerationLogEntry[], string>({
      query: (clubId) => ({ url: E.moderationLog(clubId) }),
      transformResponse: (raw: unknown) => moderationLogSchema.parse(raw).actions,
      providesTags: (_r, _e, clubId) => [{ type: 'ClubMember', id: clubId }],
    }),

    getClubMarketplace: build.query<ClubListingsPage, { clubId: string; page?: number }>({
      query: ({ clubId, page = 1 }) => ({
        url: E.marketplace(clubId),
        params: { page, limit: 20 },
      }),
      transformResponse: parseWith(clubListingsPageSchema),
      providesTags: (_r, _e, { clubId }) => [{ type: 'Club', id: `market-${clubId}` }],
    }),

    getClubGroups: build.query<
      ClubGroupsPage,
      { clubId: string; page?: number; search?: string }
    >({
      query: ({ clubId, page = 1, search }) => ({
        url: E.groups(clubId),
        params: { page, limit: 20, search: search || undefined },
      }),
      transformResponse: parseWith(clubGroupsPageSchema),
      providesTags: (_r, _e, { clubId }) => [groupsTag(clubId)],
    }),

    getClubGroupMembers: build.query<
      ClubGroupMembers,
      { clubId: string; groupId: string }
    >({
      query: ({ clubId, groupId }) => ({ url: E.groupMembers(clubId, groupId) }),
      transformResponse: parseWith(clubGroupMembersSchema),
      providesTags: (_r, _e, { groupId }) => [groupTag(groupId)],
    }),

    getClubGroupRequests: build.query<
      ClubGroupRequest[],
      { clubId: string; groupId: string }
    >({
      query: ({ clubId, groupId }) => ({ url: E.groupRequests(clubId, groupId) }),
      transformResponse: (raw: unknown) => clubGroupRequestsSchema.parse(raw).requests,
      providesTags: (_r, _e, { groupId }) => [groupTag(groupId)],
    }),

    createClubGroup: build.mutation<
      { group: ClubGroup },
      { clubId: string; data: CreateClubGroupInput }
    >({
      query: ({ clubId, data }) => ({
        url: E.groups(clubId),
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (_r, _e, { clubId }) => [
        groupsTag(clubId),
        { type: 'Club', id: clubId },
      ],
    }),

    updateClubGroup: build.mutation<
      unknown,
      { clubId: string; groupId: string; data: UpdateClubGroupInput }
    >({
      query: ({ clubId, groupId, data }) => ({
        url: E.group(clubId, groupId),
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: (_r, _e, { clubId, groupId }) => [
        groupsTag(clubId),
        groupTag(groupId),
      ],
    }),

    deleteClubGroup: build.mutation<unknown, { clubId: string; groupId: string }>({
      query: ({ clubId, groupId }) => ({
        url: E.group(clubId, groupId),
        method: 'DELETE',
      }),
      invalidatesTags: (_r, _e, { clubId }) => [
        groupsTag(clubId),
        { type: 'Club', id: clubId },
      ],
    }),

    joinClubGroup: build.mutation<
      unknown,
      { clubId: string; groupId: string; message?: string }
    >({
      query: ({ clubId, groupId, message }) => ({
        url: E.groupJoin(clubId, groupId),
        method: 'POST',
        body: message ? { message } : {},
      }),
      invalidatesTags: (_r, _e, { clubId, groupId }) => [
        groupsTag(clubId),
        groupTag(groupId),
      ],
    }),

    cancelClubGroupJoin: build.mutation<unknown, { clubId: string; groupId: string }>({
      query: ({ clubId, groupId }) => ({
        url: E.groupJoin(clubId, groupId),
        method: 'DELETE',
      }),
      invalidatesTags: (_r, _e, { clubId, groupId }) => [
        groupsTag(clubId),
        groupTag(groupId),
      ],
    }),

    leaveClubGroup: build.mutation<unknown, { clubId: string; groupId: string }>({
      query: ({ clubId, groupId }) => ({
        url: E.groupLeave(clubId, groupId),
        method: 'DELETE',
      }),
      invalidatesTags: (_r, _e, { clubId, groupId }) => [
        groupsTag(clubId),
        groupTag(groupId),
      ],
    }),

    approveClubGroupRequest: build.mutation<
      unknown,
      { clubId: string; groupId: string; userId: string }
    >({
      query: ({ clubId, groupId, userId }) => ({
        url: E.groupApprove(clubId, groupId, userId),
        method: 'POST',
      }),
      invalidatesTags: (_r, _e, { clubId, groupId }) => [
        groupsTag(clubId),
        groupTag(groupId),
      ],
    }),

    rejectClubGroupRequest: build.mutation<
      unknown,
      { clubId: string; groupId: string; userId: string }
    >({
      query: ({ clubId, groupId, userId }) => ({
        url: E.groupReject(clubId, groupId, userId),
        method: 'POST',
      }),
      invalidatesTags: (_r, _e, { groupId }) => [groupTag(groupId)],
    }),
  }),
})

export const {
  useGetConsoleMyClubsQuery,
  useGetConsoleDiscoverClubsQuery,
  useGetClubMembersPageQuery,
  useGetClubJoinRequestsQuery,
  useGetClubRoleListQuery,
  useGetClubPermissionListQuery,
  useGetClubRidesPageQuery,
  useGetClubAnalyticsReportQuery,
  useGetClubModerationLogQuery,
  useGetClubMarketplaceQuery,
  useGetClubGroupsQuery,
  useGetClubGroupMembersQuery,
  useGetClubGroupRequestsQuery,
  useCreateClubGroupMutation,
  useUpdateClubGroupMutation,
  useDeleteClubGroupMutation,
  useJoinClubGroupMutation,
  useCancelClubGroupJoinMutation,
  useLeaveClubGroupMutation,
  useApproveClubGroupRequestMutation,
  useRejectClubGroupRequestMutation,
} = clubConsoleApi
