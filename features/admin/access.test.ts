import { describe, expect, it } from 'vitest'

import {
  assignableRolesFor,
  canManageUser,
  hasPrivilegedRole,
  highestTeamRole,
  isConsoleAdmin,
  isSuperAdmin,
  roleLabel,
  rolesEditableInForm,
} from './access'

describe('admin access rules (mirror backend guards)', () => {
  it('lets ADMIN and CO_ADMIN into the console but not MODERATOR', () => {
    expect(isConsoleAdmin(['ADMIN'])).toBe(true)
    expect(isConsoleAdmin(['CO_ADMIN'])).toBe(true)
    expect(isConsoleAdmin(['MODERATOR'])).toBe(false)
    expect(isConsoleAdmin(['RIDER', 'CLUB_OWNER'])).toBe(false)
    expect(isConsoleAdmin(undefined)).toBe(false)
  })

  it('treats only ADMIN (and legacy SUPER_ADMIN) as super admin', () => {
    expect(isSuperAdmin(['ADMIN'])).toBe(true)
    expect(isSuperAdmin(['SUPER_ADMIN'])).toBe(true)
    expect(isSuperAdmin(['CO_ADMIN'])).toBe(false)
    expect(isSuperAdmin(['admin'])).toBe(true)
  })

  it('blocks co-admins from managing privileged accounts', () => {
    expect(canManageUser(['CO_ADMIN'], ['RIDER'])).toBe(true)
    expect(canManageUser(['CO_ADMIN'], ['MODERATOR'])).toBe(false)
    expect(canManageUser(['CO_ADMIN'], ['CO_ADMIN'])).toBe(false)
    expect(canManageUser(['ADMIN'], ['CO_ADMIN'])).toBe(true)
    expect(canManageUser(['MODERATOR'], ['RIDER'])).toBe(false)
  })

  it('offers co-admins only non-privileged roles', () => {
    const coAdmin = assignableRolesFor(['CO_ADMIN'])
    expect(coAdmin).not.toContain('ADMIN')
    expect(coAdmin).not.toContain('MODERATOR')
    expect(coAdmin).toContain('CLUB_OWNER')
    expect(assignableRolesFor(['ADMIN'])).toContain('CO_ADMIN')
  })

  it('detects privileged and custom roles', () => {
    expect(hasPrivilegedRole(['RIDER', 'moderator'])).toBe(true)
    expect(rolesEditableInForm(['RIDER', 'CLUB_OWNER'])).toBe(true)
    expect(rolesEditableInForm(['RIDER', 'EVENT_HOST'])).toBe(false)
  })

  it('labels roles in sentence case', () => {
    expect(roleLabel('CLUB_OWNER')).toBe('Club owner')
    expect(roleLabel('event_host')).toBe('Event host')
    expect(highestTeamRole(['MODERATOR', 'CO_ADMIN'])).toBe('CO_ADMIN')
    expect(highestTeamRole(['RIDER'])).toBeNull()
  })
})
