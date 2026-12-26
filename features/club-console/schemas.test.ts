import { describe, expect, it } from 'vitest'

import {
  clubAnalyticsReportSchema,
  clubGroupsPageSchema,
  clubJoinRequestsSchema,
  clubMembersPageSchema,
  clubRoleListSchema,
  moderationLogSchema,
  myClubsPageSchema,
} from './schemas'

/**
 * Payloads transcribed from the backend handlers (club.routes.ts, club.service.ts,
 * roles.service.ts on origin/main, 2026-12-25). They pin the shapes the console renders;
 * re-check them against a live response when the backend changes.
 */

const analyticsPayload = {
  club: {
    id: 'c1',
    name: 'Ghats Crew',
    memberCount: 3,
    createdAt: '2026-01-01T00:00:00Z',
  },
  period: '30d',
  summary: {
    totalMembers: 3,
    newMembersInPeriod: 1,
    growthRate: 50,
    activeToday: 1,
    activeWeek: 2,
    activeMonth: 2,
    dormant: 1,
    retentionRate: 67,
    totalClubDistanceKm: 412.5,
    totalSaddleHours: 9.5,
    totalRides: 4,
    completedRides: 2,
    completionRate: 50,
    avgParticipantsPerRide: 3.5,
    totalMessages: 120,
    groupCount: 2,
    moderated: 0,
  },
  ridesBreakdown: {
    total: 4,
    completed: 2,
    planned: 1,
    inProgress: 0,
    cancelled: 1,
    completionRate: 50,
  },
  peakRidingDays: [
    { day: 'Sun', count: 2, isPeak: true },
    { day: 'Mon', count: 0, isPeak: false },
  ],
  peakRidingHours: [{ hour: 6, label: '6 AM', count: 3 }],
  growthTimeline: [{ date: '2026-12-01', label: '12/1', newMembers: 1, cumulative: 3 }],
  leaderboard: [
    {
      userId: 'u1',
      name: 'Asha',
      avatar: null,
      role: 'Founder / Owner',
      roleColor: '#F59E0B',
      ridesJoined: 4,
      totalKm: 412,
      messageCount: 80,
      score: 200,
    },
  ],
  eventsSummary: { totalEvents: 1, totalTicketsSold: 12, revenue: 6000 },
  members: [
    {
      userId: 'u1',
      user: {
        id: 'u1',
        name: 'Asha',
        avatar: null,
        email: 'a@example.com',
        username: 'asha',
      },
      role: 'Founder / Owner',
      customRole: { id: 'r1', name: 'Founder / Owner', slug: 'owner' },
      status: 'ACTIVE',
      joinedAt: '2026-01-01T00:00:00Z',
      lastInteractionAt: null,
      lastMessageAt: null,
      messageCount: 80,
    },
  ],
}

describe('clubAnalyticsReportSchema', () => {
  it('parses the current analytics payload', () => {
    const r = clubAnalyticsReportSchema.safeParse(analyticsPayload)
    expect(r.success, JSON.stringify(r.error?.issues, null, 2)).toBe(true)
    const data = r.data!
    expect(data.summary.totalClubDistanceKm).toBe(412.5)
    // count → rides, label kept, cumulative kept
    expect(data.peakRidingDays[0]).toEqual({ day: 'Sun', rides: 2, isPeak: true })
    expect(data.peakRidingHours[0]).toEqual({ hour: 6, label: '6 AM', rides: 3 })
    expect(data.growthTimeline[0]).toMatchObject({ newMembers: 1, cumulative: 3 })
    expect(data.leaderboard[0].totalKm).toBe(412)
  })

  it('keeps unknown metrics as null rather than inventing zeros', () => {
    const r = clubAnalyticsReportSchema.parse({ summary: { totalMembers: 5 } })
    expect(r.summary.totalMembers).toBe(5)
    expect(r.summary.totalSaddleHours).toBeNull()
    expect(r.peakRidingDays).toEqual([])
    expect(r.ridesBreakdown).toBeUndefined()
  })

  it('rejects a payload without a summary', () => {
    expect(clubAnalyticsReportSchema.safeParse({ period: '30d' }).success).toBe(false)
  })
})

describe('clubMembersPageSchema', () => {
  it('parses dynamic-role member rows (role is a name, not an enum)', () => {
    const r = clubMembersPageSchema.parse({
      members: [
        {
          userId: 'u2',
          user: { id: 'u2', name: null, avatar: null, email: 'b@example.com' },
          role: 'Club Admin',
          roleId: 'r2',
          roleDetails: {
            id: 'r2',
            name: 'Club Admin',
            slug: 'admin',
            isSystem: true,
            color: '#fff',
          },
          joinedAt: '2026-02-01T00:00:00Z',
          status: 'SOMETHING_NEW',
          lastInteractionAt: null,
          lastMessageAt: null,
          messageCount: null,
        },
      ],
      hasMore: false,
    })
    expect(r.members[0].role).toBe('Club Admin')
    expect(r.members[0].roleDetails?.slug).toBe('admin')
    expect(r.members[0].status).toBe('ACTIVE')
    expect(r.members[0].messageCount).toBe(0)
  })
})

describe('clubJoinRequestsSchema', () => {
  it('normalises answers and keeps mutual friend counts', () => {
    const r = clubJoinRequestsSchema.parse({
      requests: [
        {
          id: 'jr1',
          clubId: 'c1',
          userId: 'u3',
          message: null,
          answers: [{ questionId: 'q1', question: 'Bike?', answer: 'Himalayan' }],
          status: 'PENDING',
          createdAt: '2026-12-20T10:00:00Z',
          updatedAt: '2026-12-20T10:00:00Z',
          user: { id: 'u3', name: 'Ravi', avatar: null, email: null },
          mutualFriendsCount: 2,
        },
        {
          id: 'jr2',
          clubId: 'c1',
          userId: 'u4',
          message: 'Hi',
          answers: 'not-an-array',
          status: 'PENDING',
          createdAt: '2026-12-21T10:00:00Z',
          user: { id: 'u4', name: 'Meera', avatar: null, email: null },
        },
      ],
    })
    expect(r.requests[0].answers).toHaveLength(1)
    expect(r.requests[0].mutualFriendsCount).toBe(2)
    expect(r.requests[1].answers).toEqual([])
  })
})

describe('clubRoleListSchema', () => {
  it('reads flat permission codes (current) and nested ones (older)', () => {
    const r = clubRoleListSchema.parse({
      roles: [
        {
          id: 'r1',
          name: 'Club Admin',
          slug: 'admin',
          description: null,
          color: null,
          icon: null,
          priority: 80,
          isSystem: true,
          scope: 'CLUB',
          scopeId: null,
          permissions: [
            { code: 'club:manage_members', name: 'Manage members', category: 'Members' },
          ],
          memberCount: 2,
        },
        {
          id: 'r2',
          name: 'Captain',
          isSystem: false,
          permissions: [{ permissionId: 'p', permission: { code: 'club:manage_rides' } }],
        },
      ],
    })
    expect(r.roles[0].permissions).toEqual(['club:manage_members'])
    expect(r.roles[1].permissions).toEqual(['club:manage_rides'])
    expect(r.roles[1].memberCount).toBeUndefined()
  })
})

describe('clubGroupsPageSchema', () => {
  it('parses the paginated group list', () => {
    const r = clubGroupsPageSchema.parse({
      items: [
        {
          id: 'g1',
          name: 'Announcements',
          description: null,
          image: null,
          creatorId: 'u1',
          clubId: 'c1',
          joinApprovalRequired: false,
          isAnnouncement: true,
          postPolicy: 'ADMINS_ONLY',
          conversationId: null,
          creator: { id: 'u1', name: 'Asha', avatar: null },
          members: [],
          joinRequests: [],
          _count: { members: 3, rides: 0, joinRequests: 0 },
          isMember: true,
          requestStatus: null,
          lastMessage: null,
          unreadCount: 0,
        },
      ],
      pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
    })
    expect(r.items[0].isAnnouncement).toBe(true)
    expect(r.items[0].postPolicy).toBe('ADMINS_ONLY')
    expect(r.pagination.total).toBe(1)
  })
})

describe('myClubsPageSchema', () => {
  it('tolerates null text fields from the club list', () => {
    const r = myClubsPageSchema.parse({
      items: [
        {
          id: 'c1',
          name: 'Ghats Crew',
          description: null,
          location: null,
          image: null,
          coverImage: null,
          clubType: null,
          isPublic: true,
          memberCount: 3,
          role: 'FOUNDER',
          activeGroupCount: 2,
          lastActivityAt: '2026-12-24T00:00:00Z',
          owner: { id: 'u1', name: 'Asha', avatar: null },
        },
      ],
      pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
    })
    expect(r.items[0].description).toBeNull()
    expect(r.items[0].role).toBe('FOUNDER')
  })
})

describe('moderationLogSchema', () => {
  it('parses audit entries with resolved users', () => {
    const r = moderationLogSchema.parse({
      actions: [
        {
          id: 'm1',
          clubId: 'c1',
          targetUserId: 'u3',
          actorId: 'u1',
          action: 'MUTE',
          reason: 'Spam',
          expiresAt: '2026-12-26T00:00:00Z',
          createdAt: '2026-12-25T00:00:00Z',
          target: { id: 'u3', name: 'Ravi', avatar: null },
          actor: null,
        },
      ],
    })
    expect(r.actions[0].target?.name).toBe('Ravi')
    expect(r.actions[0].actor).toBeNull()
  })
})
