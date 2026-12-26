/**
 * Backend paths used by the club console that `features/clubs` does not cover (or covers
 * with a stale contract). `features/clubs` hook signatures are frozen for the redesign, so
 * the console reads the real, current shapes through this sibling module instead.
 *
 * Every path was checked against `backend/src/routes/club/club.routes.ts` (origin/main).
 */
export const CLUB_CONSOLE_ENDPOINTS = {
  myClubs: '/clubs/my',
  discover: '/clubs/discover',
  members: (clubId: string) => `/clubs/${clubId}/members`,
  requests: (clubId: string) => `/clubs/${clubId}/requests`,
  roles: (clubId: string) => `/clubs/${clubId}/roles`,
  permissions: (clubId: string) => `/clubs/${clubId}/roles/permissions`,
  rides: (clubId: string) => `/clubs/${clubId}/rides`,
  analytics: (clubId: string) => `/clubs/${clubId}/analytics`,
  moderationLog: (clubId: string) => `/clubs/${clubId}/moderation`,
  marketplace: (clubId: string) => `/clubs/${clubId}/marketplace`,
  groups: (clubId: string) => `/clubs/${clubId}/groups`,
  group: (clubId: string, groupId: string) => `/clubs/${clubId}/groups/${groupId}`,
  groupMembers: (clubId: string, groupId: string) =>
    `/clubs/${clubId}/groups/${groupId}/members`,
  groupJoin: (clubId: string, groupId: string) =>
    `/clubs/${clubId}/groups/${groupId}/join`,
  groupLeave: (clubId: string, groupId: string) =>
    `/clubs/${clubId}/groups/${groupId}/members/me`,
  groupRequests: (clubId: string, groupId: string) =>
    `/clubs/${clubId}/groups/${groupId}/requests`,
  groupApprove: (clubId: string, groupId: string, userId: string) =>
    `/clubs/${clubId}/groups/${groupId}/requests/${userId}/approve`,
  groupReject: (clubId: string, groupId: string, userId: string) =>
    `/clubs/${clubId}/groups/${groupId}/requests/${userId}/reject`,
} as const
