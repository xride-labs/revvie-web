import { ADMIN_ROLES, ROLES, hasAnyRole } from '@/core/auth/roles'

/**
 * Where a signed-in person goes after sign-in. The web app is a console (owner decision 4):
 * club managers land in the club console, brand owners in the brand portal, platform staff in
 * the admin console. Anyone else (a plain rider) lands on /home, where the console shell shows
 * the "Revvie for riders lives in the app" screen with the APK download.
 */

/** Paths that must never be a post-sign-in target (they would loop back here). */
const BLOCKED_NEXT_PREFIXES = ['/login', '/continue', '/api/']

/**
 * Returns `raw` when it is a same-origin path we can safely send someone to, else null.
 * Rejects absolute and protocol-relative URLs, backslash tricks and control characters
 * (open-redirect protection), and the sign-in routes themselves.
 */
export function safeNextPath(raw: string | null | undefined): string | null {
  if (!raw) return null
  const value = raw.trim()
  if (!value.startsWith('/')) return null
  if (value.startsWith('//') || value.startsWith('/\\')) return null
  if (/[\u0000-\u001f\u007f\\]/.test(value)) return null
  const path = value.split(/[?#]/, 1)[0]
  if (
    BLOCKED_NEXT_PREFIXES.some(
      (prefix) => path === prefix.replace(/\/$/, '') || path.startsWith(prefix),
    )
  ) {
    return null
  }
  return value
}

const CLUB_MANAGER_ROLES = [ROLES.CLUB_OWNER, ROLES.CLUB_ADMIN, ROLES.CLUB_MODERATOR]
const BRAND_ROLES = [ROLES.BRAND_OWNER, ROLES.BRAND_ADMIN, ROLES.BRAND_MODERATOR]

/** Default console for a set of session roles. */
export function destinationForRoles(roles: readonly string[] | undefined): string {
  if (hasAnyRole(roles, ...CLUB_MANAGER_ROLES)) return '/home'
  if (hasAnyRole(roles, ...BRAND_ROLES)) return '/brand/dashboard'
  if (hasAnyRole(roles, ...ADMIN_ROLES)) return '/admin'
  return '/home'
}

/**
 * A teammate with the Member role or a custom one holds no brand session role, so when the
 * roles name no console and no page was asked for, the hand-off asks for their businesses.
 */
export function needsBusinessCheck(
  roles: readonly string[] | undefined,
  next: string | null | undefined,
): boolean {
  if (safeNextPath(next)) return false
  return !hasAnyRole(roles, ...CLUB_MANAGER_ROLES, ...BRAND_ROLES, ...ADMIN_ROLES)
}

/** The requested page when it is safe, else the role default. */
export function resolvePostSignInPath(
  roles: readonly string[] | undefined,
  next: string | null | undefined,
): string {
  return safeNextPath(next) ?? destinationForRoles(roles)
}

/** The hand-off route that reads the session and routes by role (app/(auth)/continue). */
export function continueHref(next: string | null | undefined): string {
  const safe = safeNextPath(next)
  return safe ? `/continue?next=${encodeURIComponent(safe)}` : '/continue'
}

/** Reads `?next=` from the current URL (client only). */
export function readNextFromLocation(): string | null {
  if (typeof window === 'undefined') return null
  return safeNextPath(new URLSearchParams(window.location.search).get('next'))
}
