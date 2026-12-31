import { describe, expect, it } from 'vitest'

import { campaignBadge } from './campaign-status'

const approved = {
  status: 'ACTIVE',
  startsAt: '2027-01-01',
  endsAt: '2027-03-01',
  budgetPaise: 50000,
  spentPaise: 0,
  impressionCap: null,
  impressionCount: 0,
} as const
const now = Date.parse('2027-02-01')

describe('campaign badge', () => {
  it('says live only while riders can be shown the ad', () => {
    expect(campaignBadge(approved, true, now)).toEqual({
      label: 'Live',
      tone: 'live',
      live: true,
    })
    const label = (over: object, verified = true) =>
      campaignBadge({ ...approved, ...over }, verified, now).label
    expect(label({}, false)).toBe('Approved')
    expect(label({ startsAt: '2027-02-10' })).toBe('Scheduled')
    expect(label({ spentPaise: 50000 })).toBe('Budget used')
    expect(label({ impressionCap: 10, impressionCount: 10 })).toBe('Cap reached')
    expect(label({ endsAt: '2027-01-15' })).toBe('Ended')
  })

  it('leaves the other states as the server has them', () => {
    expect(
      campaignBadge({ ...approved, status: 'PENDING_APPROVAL' }, false, now).label,
    ).toBe('In review')
    expect(campaignBadge({ ...approved, status: 'PAUSED' }, true, now)).toMatchObject({
      label: 'Paused',
      live: false,
    })
  })
})
