/**
 * Pure helpers shared by the club console pages. No React, no fetching: everything here is
 * unit-tested in `lib.test.ts`.
 */
import { canManageClub } from '@/core/auth/use-can'

import type {
  ClubAnalyticsReport,
  ClubPermissionRecord,
  ClubRoleRecord,
  MemberStatus,
} from './schemas'

// ── Roles ────────────────────────────────────────────────────────────────────

const LEGACY_ROLE_LABEL: Record<string, string> = {
  FOUNDER: 'Founder',
  OWNER: 'Founder',
  ADMIN: 'Admin',
  OFFICER: 'Officer',
  MEMBER: 'Member',
}

const FOUNDER_SLUGS = new Set(['owner', 'founder'])
const MANAGER_SLUGS = new Set(['owner', 'founder', 'admin'])

function slugOf(value: unknown): string | null {
  if (value && typeof value === 'object' && 'slug' in value) {
    const slug = (value as { slug?: unknown }).slug
    return typeof slug === 'string' ? slug.toLowerCase() : null
  }
  return null
}

/**
 * Display label for a membership role as the API sends it: a role name ("Club Admin"),
 * a legacy upper-case slug ("FOUNDER"), or a role object (`viewerRole` on club detail is
 * the Prisma relation). Returns null when nothing usable is present.
 */
export function roleLabel(
  role: unknown,
  details?: { name?: string | null } | null,
): string | null {
  if (typeof role === 'string' && role.trim()) {
    return LEGACY_ROLE_LABEL[role] ?? role
  }
  if (role && typeof role === 'object' && 'name' in role) {
    const name = (role as { name?: unknown }).name
    if (typeof name === 'string' && name.trim()) return name
  }
  if (details?.name) return details.name
  return null
}

/** True when the membership row belongs to the club founder/owner. */
export function isFounderMembership(
  member: {
    userId: string
    role?: unknown
    roleDetails?: { slug?: string | null } | null
  },
  ownerId: string | null | undefined,
): boolean {
  if (ownerId && member.userId === ownerId) return true
  const slug = member.roleDetails?.slug?.toLowerCase() ?? slugOf(member.role)
  if (slug && FOUNDER_SLUGS.has(slug)) return true
  return typeof member.role === 'string' && ['FOUNDER', 'OWNER'].includes(member.role)
}

/** Roles a manager may hand out: everything except the founder/owner role. */
export function assignableRoles(roles: ClubRoleRecord[]): ClubRoleRecord[] {
  return roles
    .filter((r) => !FOUNDER_SLUGS.has((r.slug ?? '').toLowerCase()))
    .sort((a, b) => {
      if (a.isSystem !== b.isSystem) return a.isSystem ? -1 : 1
      return b.priority - a.priority
    })
}

/** Permissions grouped by category, categories and names in a stable order. */
export function groupPermissions(
  permissions: ClubPermissionRecord[],
): { category: string; permissions: ClubPermissionRecord[] }[] {
  const map = new Map<string, ClubPermissionRecord[]>()
  for (const p of permissions) {
    const key = p.category || 'General'
    const list = map.get(key) ?? []
    list.push(p)
    map.set(key, list)
  }
  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([category, list]) => ({
      category,
      permissions: [...list].sort((a, b) => a.name.localeCompare(b.name)),
    }))
}

// ── Viewer access ────────────────────────────────────────────────────────────

export interface ClubViewerInput {
  isOwner?: boolean | null
  isMember?: boolean | null
  viewerRole?: unknown
  viewerPermissions?: readonly string[] | null
}

export interface ClubViewerAccess {
  isOwner: boolean
  isMember: boolean
  /** Can open the manage console at all. */
  canManage: boolean
  canReviewRequests: boolean
  canManageMembers: boolean
  canModerate: boolean
  canManageRoles: boolean
  canManageSettings: boolean
  canManageGroups: boolean
  canViewAnalytics: boolean
  /** Deleting a club is owner (or platform admin) only on the backend. */
  canDelete: boolean
}

/**
 * What the viewer may do in a club, from the club detail payload. Mirrors the backend:
 * the owner and `system:admin` pass everything; founder/admin role slugs (and the legacy
 * upper-case roles) are managers; otherwise individual `club:*` permission codes decide.
 * The backend re-checks every call, so this only decides which controls to show.
 */
export function clubViewerAccess(
  club: ClubViewerInput | null | undefined,
): ClubViewerAccess {
  const permissions = club?.viewerPermissions ?? []
  const isOwner = !!club?.isOwner
  const isPlatformAdmin = permissions.includes('system:admin')
  const roleSlug = slugOf(club?.viewerRole)
  const isRoleManager =
    (roleSlug !== null && MANAGER_SLUGS.has(roleSlug)) ||
    (typeof club?.viewerRole === 'string' &&
      ['FOUNDER', 'ADMIN'].includes(club.viewerRole as string))
  const full = isOwner || isPlatformAdmin || isRoleManager
  const has = (code: string) => full || permissions.includes(code)

  const legacyRole = typeof club?.viewerRole === 'string' ? club.viewerRole : null

  return {
    isOwner,
    isMember: isOwner || !!club?.isMember,
    canManage: full || canManageClub(isOwner, legacyRole, permissions),
    canReviewRequests: has('club:manage_join_requests') || has('club:manage_members'),
    canManageMembers: has('club:manage_members'),
    canModerate: has('club:moderate_members'),
    canManageRoles: has('club:manage_roles'),
    canManageSettings: has('club:manage_settings'),
    canManageGroups: has('club:manage_groups'),
    canViewAnalytics: has('club:view_analytics'),
    canDelete: isOwner || isPlatformAdmin,
  }
}

// ── Join requests ────────────────────────────────────────────────────────────

/** Questionnaire answers arrive as string, string[] or boolean; render them as text. */
export function formatAnswer(answer: unknown): string {
  if (Array.isArray(answer)) {
    const parts = answer
      .filter((a) => a !== null && a !== undefined && a !== '')
      .map(String)
    return parts.length ? parts.join(', ') : '—'
  }
  if (typeof answer === 'boolean') return answer ? 'Yes' : 'No'
  if (typeof answer === 'number') return String(answer)
  if (typeof answer === 'string' && answer.trim()) return answer.trim()
  return '—'
}

// ── Join questionnaire ───────────────────────────────────────────────────────

export type JoinQuestionType = 'text' | 'choice' | 'boolean'

export interface JoinQuestion {
  id: string
  question: string
  type: JoinQuestionType
  options: string[]
  required: boolean
}

/**
 * `Club.joinQuestions` is untyped JSON on the backend. Mobile writes `text`/`choice`/
 * `boolean` (lower case), older web code wrote the same, the entity model assumed upper
 * case. Accept all of them, drop entries without a prompt, and give id-less entries a
 * stable index id so editing them round-trips.
 */
export function normalizeJoinQuestions(raw: unknown): JoinQuestion[] {
  if (!Array.isArray(raw)) return []
  const out: JoinQuestion[] = []
  raw.forEach((item, index) => {
    if (!item || typeof item !== 'object') return
    const q = item as Record<string, unknown>
    const prompt = typeof q.question === 'string' ? q.question.trim() : ''
    if (!prompt) return
    const rawType = typeof q.type === 'string' ? q.type.toLowerCase() : 'text'
    const type: JoinQuestionType =
      rawType === 'choice' || rawType === 'boolean' ? rawType : 'text'
    const options = Array.isArray(q.options)
      ? q.options.filter((o): o is string => typeof o === 'string' && o.trim() !== '')
      : []
    out.push({
      id: typeof q.id === 'string' && q.id ? q.id : `q_${index}`,
      question: prompt,
      type: type === 'choice' && options.length < 2 ? 'text' : type,
      options: type === 'choice' ? options : [],
      required: q.required === true,
    })
  })
  return out
}

/** Required-answer check for the join questionnaire; returns errors keyed by question id. */
export function validateJoinAnswers(
  questions: JoinQuestion[],
  answers: Record<string, string | undefined>,
): Record<string, string> {
  const errors: Record<string, string> = {}
  for (const q of questions) {
    if (q.required && !(answers[q.id] ?? '').trim())
      errors[q.id] = 'This question needs an answer.'
  }
  return errors
}

// ── Moderation ───────────────────────────────────────────────────────────────

export const MODERATION_ACTIONS = [
  'MUTE',
  'UNMUTE',
  'SUSPEND',
  'UNSUSPEND',
  'BAN',
  'UNBAN',
] as const
export type ModerationActionCode = (typeof MODERATION_ACTIONS)[number]

export const MODERATION_ACTION_COPY: Record<
  ModerationActionCode,
  { label: string; description: string; timed: boolean; lifts: boolean }
> = {
  MUTE: {
    label: 'Mute',
    description: 'Cannot post in club group chats.',
    timed: true,
    lifts: false,
  },
  UNMUTE: { label: 'Unmute', description: 'Lift a mute.', timed: false, lifts: true },
  SUSPEND: {
    label: 'Suspend',
    description: 'Cannot join club rides or post.',
    timed: true,
    lifts: false,
  },
  UNSUSPEND: {
    label: 'Lift suspension',
    description: 'End a suspension.',
    timed: false,
    lifts: true,
  },
  BAN: {
    label: 'Ban',
    description: 'Loses access to the club and its chats.',
    timed: true,
    lifts: false,
  },
  UNBAN: { label: 'Unban', description: 'Lift a ban.', timed: false, lifts: true },
}

/** Which actions make sense for a member's current status. */
export function moderationActionsFor(status: MemberStatus): ModerationActionCode[] {
  switch (status) {
    case 'MUTED':
      return ['UNMUTE', 'SUSPEND', 'BAN']
    case 'SUSPENDED':
      return ['UNSUSPEND', 'BAN']
    case 'BANNED':
      return ['UNBAN']
    default:
      return ['MUTE', 'SUSPEND', 'BAN']
  }
}

const HOUR = 60 * 60 * 1000
export const MODERATION_DURATIONS: { label: string; ms: number | null }[] = [
  { label: '1 hour', ms: HOUR },
  { label: '24 hours', ms: 24 * HOUR },
  { label: '7 days', ms: 7 * 24 * HOUR },
  { label: '30 days', ms: 30 * 24 * HOUR },
  { label: 'Until lifted', ms: null },
]

/** Past-tense label for an audit-log action code (backend enum incl. PROMOTE/DEMOTE/KICK). */
export function moderationLogLabel(action: string): string {
  const map: Record<string, string> = {
    MUTE: 'Muted',
    UNMUTE: 'Unmuted',
    SUSPEND: 'Suspended',
    UNSUSPEND: 'Suspension lifted',
    BAN: 'Banned',
    UNBAN: 'Unbanned',
    KICK: 'Removed',
    PROMOTE: 'Promoted',
    DEMOTE: 'Demoted',
  }
  return map[action] ?? action.charAt(0) + action.slice(1).toLowerCase()
}

export const MEMBER_STATUS_COPY: Record<
  MemberStatus,
  { label: string; tone: 'neutral' | 'warning' | 'danger' }
> = {
  ACTIVE: { label: 'Active', tone: 'neutral' },
  MUTED: { label: 'Muted', tone: 'warning' },
  SUSPENDED: { label: 'Suspended', tone: 'warning' },
  BANNED: { label: 'Banned', tone: 'danger' },
}

// ── Rides ────────────────────────────────────────────────────────────────────

export const RIDE_STATUS_COPY: Record<
  string,
  { label: string; tone: 'live' | 'info' | 'neutral' | 'danger' }
> = {
  PLANNED: { label: 'Planned', tone: 'info' },
  IN_PROGRESS: { label: 'Live', tone: 'live' },
  COMPLETED: { label: 'Completed', tone: 'neutral' },
  CANCELLED: { label: 'Cancelled', tone: 'danger' },
}

export function rideStatusCopy(status: string) {
  return RIDE_STATUS_COPY[status] ?? { label: status, tone: 'neutral' as const }
}

// ── Analytics ────────────────────────────────────────────────────────────────

export const PERIOD_COPY: Record<string, { short: string; long: string }> = {
  '7d': { short: '7 days', long: 'Last 7 days' },
  '30d': { short: '30 days', long: 'Last 30 days' },
  '90d': { short: '90 days', long: 'Last 90 days' },
  '1y': { short: '1 year', long: 'Last 12 months' },
  all: { short: 'All time', long: 'All time' },
}

export interface RideBreakdownRow {
  key: 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'
  label: string
  value: number
}

/** Ride status counts for the period, in a fixed order; empty when the period has no rides. */
export function rideBreakdownRows(
  breakdown: ClubAnalyticsReport['ridesBreakdown'],
): RideBreakdownRow[] {
  if (!breakdown) return []
  const rows: RideBreakdownRow[] = [
    { key: 'PLANNED', label: 'Planned', value: breakdown.planned },
    { key: 'IN_PROGRESS', label: 'Live', value: breakdown.inProgress },
    { key: 'COMPLETED', label: 'Completed', value: breakdown.completed },
    { key: 'CANCELLED', label: 'Cancelled', value: breakdown.cancelled },
  ]
  return rows.some((r) => r.value > 0) ? rows : []
}

/** True when a chart series has at least one non-zero point (else show an empty state). */
export function hasSignal<T>(
  rows: readonly T[],
  pick: (row: T) => number | null | undefined,
) {
  return rows.some((row) => {
    const v = pick(row)
    return typeof v === 'number' && v > 0
  })
}

/**
 * Peak hours arrive as 24 buckets. Trim the leading and trailing empty hours so the chart
 * shows the riding window, keeping at least one bucket either side for context.
 */
export function trimEmptyHours<T extends { rides: number }>(hours: readonly T[]): T[] {
  const first = hours.findIndex((h) => h.rides > 0)
  if (first === -1) return []
  let last = hours.length - 1
  while (last > first && hours[last].rides === 0) last--
  return hours.slice(Math.max(0, first - 1), Math.min(hours.length, last + 2))
}

// ── Formatting ───────────────────────────────────────────────────────────────

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function formatNumber(value: number | null | undefined, digits = 0): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—'
  return value.toLocaleString('en-IN', { maximumFractionDigits: digits })
}

export function formatPrice(value: number | null | undefined, currency = 'INR'): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—'
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(value)
  } catch {
    return `${currency} ${formatNumber(value)}`
  }
}

/** "Club Admin · joined 3 Mar 2026"-style meta lines: drops empty parts. */
export function joinMeta(...parts: (string | null | undefined | false)[]): string {
  return parts
    .filter((p): p is string => typeof p === 'string' && p.trim() !== '')
    .join(' · ')
}
