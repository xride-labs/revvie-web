import { describe, expect, it } from 'vitest'

import {
  brandRouteRule,
  canEnterBrandPortal,
  canViewBrandRoute,
  isBusinessOwner,
} from './brand-access'

const owner = {
  role: 'OWNER',
  permissions: [
    'business:manage',
    'business:manage_settings',
    'business:manage_members',
    'business:manage_roles',
    'business:manage_listings',
    'business:manage_deals',
    'business:view_analytics',
  ],
}
// Seeded "Business Moderator" role (migrate-production-rbac.ts).
const moderator = {
  role: 'MODERATOR',
  permissions: ['business:manage_listings', 'business:manage_deals', 'business:view_analytics'],
}

describe('brand route access', () => {
  it('uses the most specific configured prefix', () => {
    expect(brandRouteRule('/brand/products/create')).toEqual({ anyOf: ['business:manage_listings'] })
    expect(brandRouteRule('/brand/unknown')).toBe('any')
  })

  it('lets owners see everything, billing included', () => {
    for (const path of ['/brand/billing', '/brand/team', '/brand/settings', '/brand/messages']) {
      expect(canViewBrandRoute(path, owner)).toBe(true)
    }
  })

  it('hides pages a moderator cannot call', () => {
    expect(canViewBrandRoute('/brand/products', moderator)).toBe(true)
    expect(canViewBrandRoute('/brand/campaigns/create', moderator)).toBe(true)
    expect(canViewBrandRoute('/brand/team', moderator)).toBe(false)
    expect(canViewBrandRoute('/brand/settings', moderator)).toBe(false)
    expect(canViewBrandRoute('/brand/billing', moderator)).toBe(false)
    expect(canViewBrandRoute('/brand/dashboard', moderator)).toBe(true)
  })

  it('passes platform admins except for owner-only billing', () => {
    const admin = { role: null, permissions: ['system:admin'] }
    expect(canViewBrandRoute('/brand/team', admin)).toBe(true)
    expect(canViewBrandRoute('/brand/billing', admin)).toBe(false)
    expect(isBusinessOwner({ role: 'owner', permissions: [] })).toBe(true)
  })
})

describe('who may open the brand portal', () => {
  it('lets in a team member of any business, whatever their role allows', () => {
    for (const viewerRole of ['ADMIN', 'MODERATOR', 'MEMBER', 'BOOKINGS_DESK']) {
      expect(canEnterBrandPortal([{ viewerRole, onboardingCompleted: false }])).toBe(true)
    }
  })

  it('lets in an owner once setup is finished', () => {
    expect(canEnterBrandPortal([{ viewerRole: 'OWNER', onboardingCompleted: true }])).toBe(true)
  })

  it('sends people with no business, or only an unfinished one of their own, to setup', () => {
    expect(canEnterBrandPortal([])).toBe(false)
    expect(canEnterBrandPortal([{ viewerRole: 'OWNER', onboardingCompleted: false }])).toBe(false)
    expect(canEnterBrandPortal([{ onboardingCompleted: false }])).toBe(false)
  })
})
