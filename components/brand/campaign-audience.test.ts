import { describe, expect, it } from 'vitest'

import { audienceSummary, fillDays, viewsFor } from './campaign-audience'
import { campaignState } from './campaign-status'

describe('campaign audience', () => {
  it('names who is left out', () => {
    expect(audienceSummary({})).toBe('All riders')
    expect(
      audienceSummary({ radiusKm: 10, targetBikeTypes: ['CRUISER', 'CAFE_RACER'] }),
    ).toBe('Within 10 km · Cruiser, Cafe racer riders')
  })

  it('estimates views from a budget', () => {
    expect(viewsFor('1000')).toBe(16000)
    expect(viewsFor('')).toBe(0)
  })

  it('lists every day in India time, with quiet days as zero', () => {
    const rows = fillDays(
      [{ day: '2027-01-02', impressions: 5, clicks: 1, spentPaise: 30 }],
      '2027-01-01T00:00:00Z',
      '2027-01-31T00:00:00Z',
      new Date('2027-01-03T20:00:00Z'), // already 4 January in India
    )
    expect(rows.map((r) => r.day)).toEqual([
      '2027-01-01',
      '2027-01-02',
      '2027-01-03',
      '2027-01-04',
    ])
    expect(rows.map((r) => r.impressions)).toEqual([0, 5, 0, 0])
  })

  it('shows at most fourteen days and stops at the end date', () => {
    const rows = fillDays(
      [],
      '2026-01-01T00:00:00Z',
      '2027-02-01T00:00:00Z',
      new Date('2027-01-20T06:00:00Z'),
    )
    expect(rows).toHaveLength(14)
    expect(rows.at(-1)?.day).toBe('2027-01-20')
  })

  it('treats an approved campaign past its end as ended', () => {
    const now = Date.parse('2027-02-01')
    expect(campaignState({ status: 'ACTIVE', endsAt: '2027-01-01' }, now)).toBe(
      'COMPLETED',
    )
    expect(campaignState({ status: 'ACTIVE', endsAt: '2027-03-01' }, now)).toBe('ACTIVE')
    expect(campaignState({ status: 'REJECTED', endsAt: '2027-01-01' }, now)).toBe(
      'REJECTED',
    )
  })
})
