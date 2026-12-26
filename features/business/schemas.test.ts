import { describe, expect, it } from 'vitest'

import {
  adCampaignSchema,
  brandMemberRecordSchema,
  businessListingsResponseSchema,
  businessRolesResponseSchema,
  discountSchema,
  myBusinessesResponseSchema,
  resolveMemberRole,
} from './schemas'
import businessMeFixture from './__fixtures__/business-me.json'
import campaignsFixture from './__fixtures__/campaigns.json'
import discountsFixture from './__fixtures__/discounts.json'
import { z } from 'zod'

/**
 * Contract tests against payloads captured from the running backend (brand seed
 * account `brand1@thundergear.com`, 2026-08-23). Unlike clubs/rides/marketplace/feed,
 * this domain's pre-existing `lib/server/business` types were already accurate — these
 * tests confirm that rather than documenting a correction.
 */
describe('myBusinessesResponseSchema', () => {
  it('parses a real GET /business/me payload — an array, no wrapper', () => {
    const result = myBusinessesResponseSchema.safeParse(businessMeFixture)
    expect(result.success, JSON.stringify(result.error?.issues, null, 2)).toBe(true)
  })
})

describe('adCampaignSchema', () => {
  it('parses real campaign records', () => {
    const result = z.array(adCampaignSchema).safeParse(campaignsFixture)
    expect(result.success, JSON.stringify(result.error?.issues, null, 2)).toBe(true)
  })
})

describe('discountSchema', () => {
  it('parses real discount records', () => {
    const result = z.array(discountSchema).safeParse(discountsFixture)
    expect(result.success, JSON.stringify(result.error?.issues, null, 2)).toBe(true)
  })
})

describe('team and roles (backend origin/main 2026-12-25 shapes)', () => {
  const roles = {
    roles: [
      {
        id: 'r-admin',
        name: 'Business Admin',
        slug: 'admin',
        description: 'Manage team, inventory, and campaigns',
        color: '#EF4444',
        icon: 'shield',
        priority: 80,
        isSystem: true,
        scope: 'BUSINESS',
        scopeId: null,
        permissions: [{ code: 'business:manage', name: 'Manage Business Profile', category: 'Business Management' }],
        memberCount: 1,
      },
      {
        id: 'r-custom',
        name: 'Catalogue editor',
        slug: 'catalogue_editor_x1',
        description: null,
        color: '#3B82F6',
        icon: 'shield',
        priority: 50,
        isSystem: false,
        scope: 'BUSINESS',
        scopeId: 'biz1',
        permissions: [],
        memberCount: 0,
      },
    ],
  }

  it('parses GET /business/:id/roles', () => {
    const r = businessRolesResponseSchema.safeParse(roles)
    expect(r.success, JSON.stringify(r.error?.issues)).toBe(true)
  })

  it('parses member rows that carry roleId, not the legacy role enum', () => {
    const row = {
      id: 'm1',
      businessId: 'biz1',
      userId: 'u2',
      roleId: 'r-custom',
      invitedBy: 'u1',
      joinedAt: '2026-12-01T10:00:00.000Z',
      user: { id: 'u2', name: 'Asha', email: 'asha@example.com', avatar: null },
    }
    const parsed = brandMemberRecordSchema.parse(row)
    const all = businessRolesResponseSchema.parse(roles).roles
    expect(resolveMemberRole(parsed, all)?.name).toBe('Catalogue editor')
    expect(resolveMemberRole({ roleId: 'gone' }, all)).toBeNull()
  })

  it('parses GET /business/:id/listings with a real total', () => {
    const r = businessListingsResponseSchema.parse({
      items: [
        {
          id: 'l1',
          title: 'Touring jacket',
          price: 8999,
          currency: 'INR',
          category: 'Gear',
          condition: 'New',
          images: [],
          status: 'ACTIVE',
          createdAt: '2026-12-01T10:00:00.000Z',
        },
      ],
      pagination: { page: 1, limit: 20, total: 31, totalPages: 2 },
    })
    expect(r.pagination.total).toBe(31)
  })
})
