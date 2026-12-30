/**
 * Which business permission each brand portal page needs. Mirrors the backend guards in
 * `business.routes.ts` / `payments.routes.ts` (backend origin/main, 2026-12-25), so the
 * shell only shows pages whose API calls will succeed for the viewer:
 *
 * - inquiries, campaigns, discounts → `business:manage_deals`
 * - products, services, owner listings → `business:manage_listings`
 * - analytics → `business:view_analytics`
 * - members → `business:manage_members`; custom roles → `business:manage_roles`
 * - profile, logo/cover, documents, submit → `business:manage_settings`
 * - billing (`/payments/brand-*`) → the business owner only (no permission code)
 *
 * Platform admins hold `system:admin`, which passes every code (as in `RolesService`).
 */
export type BrandAccessRule = { anyOf: readonly string[] } | 'owner' | 'any'

export const BRAND_ROUTE_ACCESS: Record<string, BrandAccessRule> = {
  '/brand/dashboard': 'any',
  '/brand/messages': { anyOf: ['business:manage_deals'] },
  '/brand/products': { anyOf: ['business:manage_listings'] },
  '/brand/services': { anyOf: ['business:manage_listings'] },
  '/brand/marketplace': { anyOf: ['business:manage_listings'] },
  '/brand/campaigns': { anyOf: ['business:manage_deals'] },
  '/brand/discounts': { anyOf: ['business:manage_deals'] },
  '/brand/analytics': { anyOf: ['business:view_analytics'] },
  '/brand/team': { anyOf: ['business:manage_members', 'business:manage_roles'] },
  '/brand/billing': 'owner',
  '/brand/settings': { anyOf: ['business:manage_settings'] },
}

export interface BrandViewer {
  permissions: readonly string[]
  /** Legacy upper-cased viewer role from `GET /business/:id` ("OWNER", ...). */
  role: string | null
}

export function hasBrandPermission(viewer: BrandViewer, ...codes: string[]): boolean {
  if (viewer.permissions.includes('system:admin')) return true
  return codes.some((c) => viewer.permissions.includes(c))
}

export function isBusinessOwner(viewer: BrandViewer): boolean {
  return (viewer.role ?? '').toUpperCase() === 'OWNER'
}

/** Longest configured prefix of `pathname` (so `/brand/products/create` uses products). */
export function brandRouteRule(pathname: string): BrandAccessRule {
  const key = Object.keys(BRAND_ROUTE_ACCESS)
    .filter((k) => pathname === k || pathname.startsWith(`${k}/`))
    .sort((a, b) => b.length - a.length)[0]
  return key ? BRAND_ROUTE_ACCESS[key] : 'any'
}

export function canViewBrandRoute(pathname: string, viewer: BrandViewer): boolean {
  const rule = brandRouteRule(pathname)
  if (rule === 'any') return true
  if (rule === 'owner') return isBusinessOwner(viewer)
  return hasBrandPermission(viewer, ...rule.anyOf)
}

/**
 * The portal opens for anyone on a business team, whatever their role allows: each page then
 * checks its own permission. Only an owner who has not finished setup is sent back to it.
 */
export function canEnterBrandPortal(
  businesses: readonly { viewerRole?: string | null; onboardingCompleted?: boolean }[],
): boolean {
  return businesses.some(
    (b) =>
      b.onboardingCompleted || (!!b.viewerRole && b.viewerRole.toUpperCase() !== 'OWNER'),
  )
}
