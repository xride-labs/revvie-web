import { describe, expect, it } from 'vitest'

import {
  assignableRoles,
  clubViewerAccess,
  formatAnswer,
  groupPermissions,
  hasSignal,
  isFounderMembership,
  moderationActionsFor,
  moderationLogLabel,
  normalizeJoinQuestions,
  rideBreakdownRows,
  roleLabel,
  trimEmptyHours,
  validateJoinAnswers,
} from './lib'
import type { ClubRoleRecord } from './schemas'

const role = (over: Partial<ClubRoleRecord>): ClubRoleRecord => ({
  id: 'r',
  name: 'Role',
  slug: 'role',
  description: null,
  isSystem: false,
  priority: 0,
  permissions: [],
  ...over,
})

describe('roleLabel', () => {
  it('maps legacy upper-case roles to sentence case', () => {
    expect(roleLabel('FOUNDER')).toBe('Founder')
    expect(roleLabel('OFFICER')).toBe('Officer')
  })
  it('keeps dynamic role names as sent', () => {
    expect(roleLabel('Club Admin')).toBe('Club Admin')
  })
  it('reads a role object (viewerRole is the Prisma relation)', () => {
    expect(roleLabel({ name: 'Ride Captain', slug: 'ride_captain' })).toBe('Ride Captain')
  })
  it('falls back to roleDetails, then null', () => {
    expect(roleLabel(undefined, { name: 'Moderator' })).toBe('Moderator')
    expect(roleLabel(undefined)).toBeNull()
  })
})

describe('isFounderMembership', () => {
  it('detects the owner by id or founder slug', () => {
    expect(isFounderMembership({ userId: 'u1' }, 'u1')).toBe(true)
    expect(
      isFounderMembership({ userId: 'u2', roleDetails: { slug: 'owner' } }, 'u1'),
    ).toBe(true)
    expect(isFounderMembership({ userId: 'u2', role: 'FOUNDER' }, null)).toBe(true)
    expect(
      isFounderMembership({ userId: 'u2', roleDetails: { slug: 'admin' } }, 'u1'),
    ).toBe(false)
  })
})

describe('assignableRoles', () => {
  it('drops the owner role and lists system roles first by priority', () => {
    const list = assignableRoles([
      role({ id: 'c', name: 'Custom', isSystem: false, priority: 90 }),
      role({ id: 'o', slug: 'owner', isSystem: true, priority: 100 }),
      role({ id: 'm', slug: 'member', isSystem: true, priority: 10 }),
      role({ id: 'a', slug: 'admin', isSystem: true, priority: 80 }),
    ])
    expect(list.map((r) => r.id)).toEqual(['a', 'm', 'c'])
  })
})

describe('groupPermissions', () => {
  it('groups by category in alphabetical order', () => {
    const groups = groupPermissions([
      { code: 'b', name: 'B', description: null, category: 'Rides' },
      { code: 'a', name: 'A', description: null, category: 'Members' },
      { code: 'c', name: 'C', description: null, category: 'Members' },
    ])
    expect(groups.map((g) => g.category)).toEqual(['Members', 'Rides'])
    expect(groups[0].permissions.map((p) => p.code)).toEqual(['a', 'c'])
  })
})

describe('clubViewerAccess', () => {
  it('gives the owner everything, including delete', () => {
    const a = clubViewerAccess({ isOwner: true, viewerPermissions: [] })
    expect(a.canManage && a.canDelete && a.canViewAnalytics && a.canManageRoles).toBe(
      true,
    )
  })
  it('treats an admin role object as a manager but not as owner', () => {
    const a = clubViewerAccess({
      isMember: true,
      viewerRole: { name: 'Club Admin', slug: 'admin' },
      viewerPermissions: [],
    })
    expect(a.canManage).toBe(true)
    expect(a.canDelete).toBe(false)
  })
  it('uses individual permission codes for custom roles', () => {
    const a = clubViewerAccess({
      isMember: true,
      viewerRole: { name: 'Captain', slug: 'ride_captain' },
      viewerPermissions: ['club:manage_members', 'club:view_analytics'],
    })
    expect(a.canManage).toBe(true)
    expect(a.canManageMembers).toBe(true)
    expect(a.canViewAnalytics).toBe(true)
    expect(a.canManageRoles).toBe(false)
  })
  it('gives a plain member no console access', () => {
    const a = clubViewerAccess({ isMember: true, viewerPermissions: ['club:view_club'] })
    expect(a.canManage).toBe(false)
    expect(a.isMember).toBe(true)
  })
  it('lets platform admins delete', () => {
    expect(clubViewerAccess({ viewerPermissions: ['system:admin'] }).canDelete).toBe(true)
  })
})

describe('formatAnswer', () => {
  it('renders every answer shape as text', () => {
    expect(formatAnswer(['a', 'b'])).toBe('a, b')
    expect(formatAnswer(true)).toBe('Yes')
    expect(formatAnswer('  hi ')).toBe('hi')
    expect(formatAnswer('')).toBe('—')
    expect(formatAnswer(null)).toBe('—')
  })
})

describe('normalizeJoinQuestions', () => {
  it('accepts mobile and legacy shapes and drops junk', () => {
    const qs = normalizeJoinQuestions([
      { id: 'a', question: 'Bike?', type: 'TEXT', required: true },
      { question: 'Level', type: 'choice', options: ['New', 'Pro'] },
      { id: 'c', question: 'Licence?', type: 'boolean' },
      { id: 'd', question: '   ' },
      'nope',
      { id: 'e', question: 'One option', type: 'choice', options: ['Only'] },
    ])
    expect(qs.map((q) => q.id)).toEqual(['a', 'q_1', 'c', 'e'])
    expect(qs[0]).toMatchObject({ type: 'text', required: true })
    expect(qs[1]).toMatchObject({
      type: 'choice',
      options: ['New', 'Pro'],
      required: false,
    })
    expect(qs[2].type).toBe('boolean')
    // A choice question with fewer than 2 options degrades to free text.
    expect(qs[3].type).toBe('text')
  })
  it('returns [] for non-arrays', () => {
    expect(normalizeJoinQuestions(null)).toEqual([])
  })
})

describe('validateJoinAnswers', () => {
  it('flags only required, blank answers', () => {
    const qs = normalizeJoinQuestions([
      { id: 'a', question: 'A', required: true },
      { id: 'b', question: 'B' },
    ])
    expect(validateJoinAnswers(qs, { a: ' ' })).toEqual({ a: expect.any(String) })
    expect(validateJoinAnswers(qs, { a: 'ok' })).toEqual({})
  })
})

describe('moderation helpers', () => {
  it('offers lifting actions for the current status', () => {
    expect(moderationActionsFor('ACTIVE')).toEqual(['MUTE', 'SUSPEND', 'BAN'])
    expect(moderationActionsFor('BANNED')).toEqual(['UNBAN'])
  })
  it('labels audit actions, including codes the console never sends', () => {
    expect(moderationLogLabel('KICK')).toBe('Removed')
    expect(moderationLogLabel('SOMETHING')).toBe('Something')
  })
})

describe('analytics helpers', () => {
  it('returns no ride breakdown rows when the period is empty', () => {
    expect(
      rideBreakdownRows({
        total: 0,
        completed: 0,
        planned: 0,
        inProgress: 0,
        cancelled: 0,
      }),
    ).toEqual([])
    expect(rideBreakdownRows(null)).toEqual([])
  })
  it('keeps the fixed status order when there is data', () => {
    const rows = rideBreakdownRows({
      total: 3,
      completed: 2,
      planned: 1,
      inProgress: 0,
      cancelled: 0,
    })
    expect(rows.map((r) => r.key)).toEqual([
      'PLANNED',
      'IN_PROGRESS',
      'COMPLETED',
      'CANCELLED',
    ])
  })
  it('detects series with no signal', () => {
    expect(hasSignal([{ v: 0 }, { v: 0 }], (r) => r.v)).toBe(false)
    expect(hasSignal([{ v: 0 }, { v: 2 }], (r) => r.v)).toBe(true)
  })
  it('trims empty hours around the riding window', () => {
    const hours = Array.from({ length: 24 }, (_, hour) => ({
      hour,
      rides: hour === 7 || hour === 9 ? 1 : 0,
    }))
    expect(trimEmptyHours(hours).map((h) => h.hour)).toEqual([6, 7, 8, 9, 10])
    expect(trimEmptyHours(hours.map((h) => ({ ...h, rides: 0 })))).toEqual([])
  })
})
