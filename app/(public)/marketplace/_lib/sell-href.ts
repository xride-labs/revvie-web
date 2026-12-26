import {
  BRAND_PORTAL_ROLES,
  CLUB_PORTAL_ROLES,
  hasAnyRole,
} from '@/core/auth/roles'

/**
 * Where a signed-in visitor lists an item from the web. Selling on the web is a console job
 * (owner decision 4): club managers use the club console form, brand teams the brand
 * portal's product form. Riders without either list from the mobile app, so they get no
 * web "sell" button at all (it would only lead to the no-access screen).
 */
export function sellHrefFor(roles: readonly string[] | undefined): string | null {
  if (hasAnyRole(roles, ...CLUB_PORTAL_ROLES)) return '/marketplace/create'
  if (hasAnyRole(roles, ...BRAND_PORTAL_ROLES)) return '/brand/products/create'
  return null
}
