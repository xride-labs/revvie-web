import { ADMIN_ROLES, SUPER_ADMIN_ROLES, hasAnyRole } from '@/core/auth/roles'

/**
 * Admin capability rules, mirrored from the backend so the console only offers what the API
 * will accept (backend `src/middlewares/rbac.ts` + `src/routes/admin/admin.routes.ts`):
 *
 * - `requireAdmin` = ADMIN | CO_ADMIN: users list/detail/create/edit/status, rides, clubs,
 *   reports, approvals, weekly activity, roles list.
 * - `requireSuperAdmin` = ADMIN: platform stats, settings, user delete, `PATCH
 *   /users/:id/role` (grant a role), roles CRUD and bulk role assignment.
 * - A co-admin may not edit, verify or grant a "privileged" account or role
 *   (SUPER_ADMIN, SYSTEM_ADMIN, ADMIN, CO_ADMIN, MODERATOR).
 * - MODERATOR has no admin console access at all.
 */

/** Global roles the backend's admin user validators accept (`updateAdminUserSchema`). */
export const ASSIGNABLE_USER_ROLES = [
  'ADMIN',
  'CO_ADMIN',
  'MODERATOR',
  'RIDER',
  'SELLER',
  'CLUB_OWNER',
  'CLUB_ADMIN',
  'CLUB_MODERATOR',
  'BRAND_OWNER',
  'BRAND_ADMIN',
  'BRAND_MODERATOR',
] as const

export type AssignableUserRole = (typeof ASSIGNABLE_USER_ROLES)[number]

/** Roles a co-admin cannot assign and whose holders a co-admin cannot modify. */
export const PRIVILEGED_ROLES = [
  'SUPER_ADMIN',
  'SYSTEM_ADMIN',
  'ADMIN',
  'CO_ADMIN',
  'MODERATOR',
] as const

/** The three platform-team levels shown on the Team page, highest first. */
export const TEAM_ROLES = ['ADMIN', 'CO_ADMIN', 'MODERATOR'] as const
export type TeamRole = (typeof TEAM_ROLES)[number]

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'Super admin',
  SYSTEM_ADMIN: 'System admin',
  ADMIN: 'Admin',
  CO_ADMIN: 'Co-admin',
  MODERATOR: 'Moderator',
  RIDER: 'Rider',
  SELLER: 'Seller',
  CLUB_OWNER: 'Club owner',
  CLUB_ADMIN: 'Club admin',
  CLUB_MODERATOR: 'Club moderator',
  BRAND_OWNER: 'Brand owner',
  BRAND_ADMIN: 'Brand admin',
  BRAND_MODERATOR: 'Brand moderator',
  USER: 'User',
}

/** "CLUB_OWNER" → "Club owner"; unknown custom slugs are humanised the same way. */
export function roleLabel(role: string): string {
  const key = role.toUpperCase()
  if (ROLE_LABELS[key]) return ROLE_LABELS[key]
  const words = key.toLowerCase().split(/[_\s-]+/).filter(Boolean)
  if (words.length === 0) return role
  const text = words.join(' ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

const upper = (roles: readonly string[] | undefined) =>
  (roles ?? []).map((r) => r.toUpperCase())

export function isConsoleAdmin(roles: readonly string[] | undefined): boolean {
  return hasAnyRole(upper(roles), ...ADMIN_ROLES)
}

export function isSuperAdmin(roles: readonly string[] | undefined): boolean {
  return hasAnyRole(upper(roles), ...SUPER_ADMIN_ROLES)
}

export function hasPrivilegedRole(roles: readonly string[] | undefined): boolean {
  return upper(roles).some((r) => (PRIVILEGED_ROLES as readonly string[]).includes(r))
}

/** Whether the viewer may edit / change status of an account holding `targetRoles`. */
export function canManageUser(
  viewerRoles: readonly string[] | undefined,
  targetRoles: readonly string[] | undefined,
): boolean {
  if (!isConsoleAdmin(viewerRoles)) return false
  return isSuperAdmin(viewerRoles) || !hasPrivilegedRole(targetRoles)
}

/** Roles the viewer may put in a create/edit form. */
export function assignableRolesFor(
  viewerRoles: readonly string[] | undefined,
): AssignableUserRole[] {
  if (isSuperAdmin(viewerRoles)) return [...ASSIGNABLE_USER_ROLES]
  return ASSIGNABLE_USER_ROLES.filter(
    (r) => !(PRIVILEGED_ROLES as readonly string[]).includes(r),
  )
}

/**
 * `PATCH /admin/users/:id` replaces every role assignment and only accepts
 * ASSIGNABLE_USER_ROLES. A user holding anything else (a custom role) would either fail
 * validation or lose that role, so the form must not offer role edits for them.
 */
export function rolesEditableInForm(roles: readonly string[] | undefined): boolean {
  return upper(roles).every((r) => (ASSIGNABLE_USER_ROLES as readonly string[]).includes(r))
}

/** Highest platform-team role a user holds, if any. */
export function highestTeamRole(roles: readonly string[] | undefined): TeamRole | null {
  const held = upper(roles)
  return TEAM_ROLES.find((r) => held.includes(r)) ?? null
}
