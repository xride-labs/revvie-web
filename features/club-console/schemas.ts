import { z } from 'zod'

/**
 * Contracts for the club console, transcribed from the current backend source
 * (`backend/src/routes/club/club.routes.ts`, `services/club/club.service.ts`,
 * `services/roles.service.ts`, origin/main 2026-12-25).
 *
 * Why a sibling of `features/clubs/schemas.ts`: those schemas predate the dynamic-roles
 * migration. Membership `role` is now a Role relation (the API sends the role *name*, e.g.
 * "Club Admin", plus `roleId`/`roleDetails`), analytics returns `count`/`cumulative`/`totalKm`
 * rather than the old `rides`/`count`/`totalDistanceKm`, and roles list flat permission codes.
 * The frozen hooks keep their types; the console parses the real shapes here.
 *
 * The schemas are deliberately tolerant of missing optional fields (null → "—" in the UI)
 * but never invent values: an unknown metric stays `null`, never `0`.
 */

const text = () =>
  z
    .string()
    .nullish()
    .transform((v) => v ?? null)
const count = () =>
  z
    .number()
    .nullish()
    .transform((v) => v ?? 0)
/** A metric that may be absent: absent stays null so the UI prints "—". */
const metric = () =>
  z
    .number()
    .nullish()
    .transform((v) => (typeof v === 'number' && Number.isFinite(v) ? v : null))
const flag = (fallback = false) =>
  z
    .boolean()
    .nullish()
    .transform((v) => v ?? fallback)

export const userRefSchema = z.object({
  id: z.string(),
  name: text(),
  avatar: text(),
  email: text().optional(),
  username: text().optional(),
})
export type UserRef = z.infer<typeof userRefSchema>

export const paginationMetaSchema = z.object({
  page: z.number(),
  limit: z.number(),
  total: z.number(),
  totalPages: z.number(),
})
export type PaginationMeta = z.infer<typeof paginationMetaSchema>

export const memberStatusSchema = z
  .enum(['ACTIVE', 'MUTED', 'SUSPENDED', 'BANNED'])
  .catch('ACTIVE')
export type MemberStatus = z.infer<typeof memberStatusSchema>

/** The role relation as the API embeds it (`roleDetails`, `customRole`). */
export const roleRefSchema = z.object({
  id: z.string().optional(),
  name: text(),
  slug: text(),
  isSystem: z.boolean().optional(),
})

// ── Club lists ───────────────────────────────────────────────────────────────

export const clubListItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: text(),
  location: text(),
  image: text(),
  coverImage: text(),
  clubType: text(),
  isPublic: flag(true),
  verified: flag(),
  memberCount: count(),
  /** `/clubs/my` only: "FOUNDER" for owners, else the role name ("Club Admin"). */
  role: text().optional(),
  roleDetails: roleRefSchema.nullish(),
  activeGroupCount: metric().optional(),
  lastActivityAt: text().optional(),
  owner: z.object({ id: z.string(), name: text() }).nullish(),
})
export type ClubListItem = z.infer<typeof clubListItemSchema>

/** `GET /clubs/my` → `{ items, pagination }`. */
export const myClubsPageSchema = z.object({
  items: z.array(clubListItemSchema),
  pagination: paginationMetaSchema,
})
export type MyClubsPage = z.infer<typeof myClubsPageSchema>

/** `GET /clubs/discover` → `{ clubs, hasMore }` (no total). */
export const discoverClubsPageSchema = z.object({
  clubs: z.array(clubListItemSchema),
  hasMore: flag(),
})
export type DiscoverClubsPage = z.infer<typeof discoverClubsPageSchema>

// ── Members and requests ─────────────────────────────────────────────────────

/** `GET /clubs/:id/members` row (20 per page, `hasMore`, no total). */
export const clubMemberRowSchema = z.object({
  userId: z.string(),
  user: userRefSchema,
  role: z.unknown().optional(),
  roleId: text().optional(),
  roleDetails: roleRefSchema.nullish(),
  joinedAt: z.string(),
  status: memberStatusSchema,
  lastInteractionAt: text().optional(),
  lastMessageAt: text().optional(),
  messageCount: count(),
})
export type ClubMemberRow = z.infer<typeof clubMemberRowSchema>

export const clubMembersPageSchema = z.object({
  members: z.array(clubMemberRowSchema),
  hasMore: flag(),
})
export type ClubMembersPage = z.infer<typeof clubMembersPageSchema>

export const joinRequestStatusSchema = z.enum(['PENDING', 'APPROVED', 'REJECTED', 'ALL'])
export type JoinRequestStatusFilter = z.infer<typeof joinRequestStatusSchema>

const rawAnswerSchema = z.object({
  questionId: z.string().nullish(),
  question: z.string().nullish(),
  answer: z.unknown(),
})

/** `GET /clubs/:id/requests?status=` row. */
export const clubJoinRequestRowSchema = z.object({
  id: z.string(),
  clubId: z.string(),
  userId: z.string(),
  message: text(),
  answers: z
    .array(rawAnswerSchema)
    .nullish()
    .catch(null)
    .transform((list) => list ?? []),
  status: z.string(),
  createdAt: z.string(),
  updatedAt: text().optional(),
  user: userRefSchema,
  mutualFriendsCount: metric().optional(),
})
export type ClubJoinRequestRow = z.infer<typeof clubJoinRequestRowSchema>

export const clubJoinRequestsSchema = z.object({
  requests: z.array(clubJoinRequestRowSchema),
})

// ── Roles and permissions ────────────────────────────────────────────────────

/** Roles list either flat (`{code,name,category}`, current) or nested (`{permission}`). */
const rolePermissionSchema = z
  .object({
    code: z.string().optional(),
    name: z.string().optional(),
    category: z.string().optional(),
    permission: z.object({ code: z.string() }).partial().optional(),
  })
  .transform((p) => p.code ?? p.permission?.code ?? null)

export const clubRoleRecordSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: text(),
  description: text(),
  isSystem: flag(),
  priority: count(),
  scopeId: text().optional(),
  permissions: z
    .array(rolePermissionSchema)
    .nullish()
    .transform((list) => (list ?? []).filter((c): c is string => typeof c === 'string')),
  memberCount: metric().optional(),
})
export type ClubRoleRecord = z.infer<typeof clubRoleRecordSchema>

export const clubRoleListSchema = z.object({ roles: z.array(clubRoleRecordSchema) })

export const clubPermissionRecordSchema = z.object({
  id: z.string().optional(),
  code: z.string(),
  name: z.string(),
  description: text(),
  category: text().transform((v) => v ?? 'General'),
})
export type ClubPermissionRecord = z.infer<typeof clubPermissionRecordSchema>

export const clubPermissionListSchema = z.object({
  permissions: z.array(clubPermissionRecordSchema),
})

// ── Rides ────────────────────────────────────────────────────────────────────

export const clubRideStatusSchema = z.enum([
  'PLANNED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
])
export type ClubRideStatus = z.infer<typeof clubRideStatusSchema>

export const clubRideRowSchema = z.object({
  id: z.string(),
  title: z.string(),
  status: z.string(),
  scheduledAt: text(),
  startLocation: text(),
  endLocation: text(),
  distance: metric(),
  creator: z.object({ id: z.string(), name: text() }).nullish(),
  _count: z.object({ participants: count() }).partial().nullish(),
  participantCount: metric().optional(),
})
export type ClubRideRow = z.infer<typeof clubRideRowSchema>

export const clubRidesPageSchema = z.object({
  items: z.array(clubRideRowSchema),
  pagination: paginationMetaSchema,
})
export type ClubRidesPage = z.infer<typeof clubRidesPageSchema>

// ── Sub-groups ───────────────────────────────────────────────────────────────

export const clubGroupSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: text(),
  image: text(),
  creatorId: z.string(),
  joinApprovalRequired: flag(),
  isAnnouncement: flag(),
  postPolicy: text().transform((v) => (v === 'ADMINS_ONLY' ? 'ADMINS_ONLY' : 'ALL')),
  creator: z.object({ id: z.string(), name: text() }).nullish(),
  isMember: flag(),
  requestStatus: text().optional(),
  _count: z.object({ members: count(), rides: count() }).partial().nullish(),
  updatedAt: text().optional(),
})
export type ClubGroup = z.infer<typeof clubGroupSchema>

export const clubGroupsPageSchema = z.object({
  items: z.array(clubGroupSchema),
  pagination: paginationMetaSchema,
})
export type ClubGroupsPage = z.infer<typeof clubGroupsPageSchema>

export const clubGroupMemberSchema = z.object({
  userId: z.string(),
  user: userRefSchema,
  joinedAt: text(),
  isCreator: flag(),
})
export type ClubGroupMember = z.infer<typeof clubGroupMemberSchema>

export const clubGroupMembersSchema = z.object({
  members: z.array(clubGroupMemberSchema),
  canManage: flag(),
})
export type ClubGroupMembers = z.infer<typeof clubGroupMembersSchema>

export const clubGroupRequestSchema = z.object({
  id: z.string(),
  userId: z.string(),
  message: text(),
  status: z.string(),
  createdAt: z.string(),
  user: userRefSchema,
})
export type ClubGroupRequest = z.infer<typeof clubGroupRequestSchema>

export const clubGroupRequestsSchema = z.object({
  requests: z.array(clubGroupRequestSchema),
})

/** `POST /clubs/:id/groups` (backend: name 2-120, description ≤1000). */
export const createClubGroupInputSchema = z.object({
  name: z.string().trim().min(2, 'Use at least 2 characters').max(120),
  description: z.string().trim().max(1000).optional(),
  joinApprovalRequired: z.boolean(),
})
export type CreateClubGroupInput = z.infer<typeof createClubGroupInputSchema>

/** `PATCH /clubs/:id/groups/:groupId` (no defaults, omitted = unchanged). */
export const updateClubGroupInputSchema = z.object({
  name: z.string().trim().min(2, 'Use at least 2 characters').max(120).optional(),
  description: z.string().max(1000).nullable().optional(),
  joinApprovalRequired: z.boolean().optional(),
  postPolicy: z.enum(['ALL', 'ADMINS_ONLY']).optional(),
})
export type UpdateClubGroupInput = z.infer<typeof updateClubGroupInputSchema>

// ── Club market ──────────────────────────────────────────────────────────────

export const clubListingSchema = z.object({
  id: z.string(),
  title: z.string(),
  price: metric(),
  currency: text().transform((v) => v ?? 'INR'),
  category: text(),
  condition: text(),
  images: z
    .array(z.string())
    .nullish()
    .transform((v) => v ?? []),
  featured: flag(),
  seller: z.object({ id: z.string(), name: text() }).nullish(),
  createdAt: z.string(),
})
export type ClubListing = z.infer<typeof clubListingSchema>

export const clubListingsPageSchema = z.object({
  items: z.array(clubListingSchema),
  pagination: paginationMetaSchema,
})
export type ClubListingsPage = z.infer<typeof clubListingsPageSchema>

// ── Moderation log ───────────────────────────────────────────────────────────

export const moderationLogEntrySchema = z.object({
  id: z.string(),
  action: z.string(),
  reason: text(),
  expiresAt: text(),
  createdAt: z.string(),
  targetUserId: z.string(),
  actorId: z.string(),
  target: z.object({ id: z.string(), name: text() }).nullish(),
  actor: z.object({ id: z.string(), name: text() }).nullish(),
})
export type ModerationLogEntry = z.infer<typeof moderationLogEntrySchema>

export const moderationLogSchema = z.object({
  actions: z.array(moderationLogEntrySchema),
})

// ── Analytics ────────────────────────────────────────────────────────────────

export const ANALYTICS_PERIODS = ['7d', '30d', '90d', '1y', 'all'] as const
export const analyticsPeriodSchema = z.enum(ANALYTICS_PERIODS)
export type AnalyticsPeriod = z.infer<typeof analyticsPeriodSchema>

/** `GET /clubs/:id/analytics?period=` (gated by `club:view_analytics`). */
export const clubAnalyticsReportSchema = z.object({
  period: z.string().optional(),
  club: z
    .object({ name: text(), memberCount: metric(), createdAt: text() })
    .partial()
    .nullish(),
  summary: z.object({
    totalMembers: metric(),
    newMembersInPeriod: metric(),
    growthRate: metric(),
    activeToday: metric(),
    activeWeek: metric(),
    activeMonth: metric(),
    dormant: metric(),
    retentionRate: metric(),
    totalClubDistanceKm: metric(),
    totalSaddleHours: metric(),
    totalRides: metric(),
    completedRides: metric(),
    completionRate: metric(),
    avgParticipantsPerRide: metric(),
    totalMessages: metric(),
    groupCount: metric(),
    moderated: metric(),
  }),
  ridesBreakdown: z
    .object({
      total: count(),
      completed: count(),
      planned: count(),
      inProgress: count(),
      cancelled: count(),
    })
    .nullish(),
  peakRidingDays: z
    .array(
      z
        .object({
          day: z.string(),
          count: z.number().optional(),
          rides: z.number().optional(),
          isPeak: flag(),
        })
        .transform((d) => ({
          day: d.day,
          rides: d.count ?? d.rides ?? 0,
          isPeak: d.isPeak,
        })),
    )
    .nullish()
    .transform((v) => v ?? []),
  peakRidingHours: z
    .array(
      z
        .object({
          hour: z.number(),
          label: z.string().optional(),
          count: z.number().optional(),
          rides: z.number().optional(),
        })
        .transform((h) => ({
          hour: h.hour,
          label: h.label ?? String(h.hour),
          rides: h.count ?? h.rides ?? 0,
        })),
    )
    .nullish()
    .transform((v) => v ?? []),
  growthTimeline: z
    .array(
      z
        .object({
          date: z.string(),
          label: z.string().optional(),
          newMembers: z.number().optional(),
          count: z.number().optional(),
          cumulative: z.number().optional(),
        })
        .transform((g) => ({
          date: g.date,
          label: g.label ?? g.date,
          newMembers: g.newMembers ?? g.count ?? 0,
          cumulative: g.cumulative ?? null,
        })),
    )
    .nullish()
    .transform((v) => v ?? []),
  leaderboard: z
    .array(
      z.object({
        userId: z.string(),
        name: z.string(),
        avatar: text(),
        role: text().optional(),
        ridesJoined: count(),
        totalKm: metric().optional(),
        totalDistanceKm: metric().optional(),
        messageCount: metric().optional(),
      }),
    )
    .nullish()
    .transform((v) => v ?? []),
  eventsSummary: z
    .object({
      totalEvents: metric(),
      totalTicketsSold: metric(),
      revenue: metric(),
    })
    .partial()
    .nullish(),
  members: z
    .array(
      z.object({
        userId: z.string(),
        user: userRefSchema.nullish(),
        role: z.unknown().optional(),
        status: memberStatusSchema,
        joinedAt: text(),
        lastInteractionAt: text(),
        lastMessageAt: text(),
        messageCount: count(),
      }),
    )
    .nullish()
    .transform((v) => v ?? []),
})
export type ClubAnalyticsReport = z.infer<typeof clubAnalyticsReportSchema>
