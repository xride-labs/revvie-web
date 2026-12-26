import { describe, expect, it } from 'vitest'

import {
  displayableInviteCode,
  formatPrice,
  formatRideTime,
  humanizeEnum,
  plural,
  truncate,
} from './format'

describe('share formatting', () => {
  it('pluralises with Indian digit grouping', () => {
    expect(plural(1, 'member')).toBe('1 member')
    expect(plural(12000, 'member')).toBe('12,000 members')
  })

  it('formats prices and survives a bad currency code', () => {
    expect(formatPrice(45000, 'INR')).toBe('₹45,000')
    expect(formatPrice(10, 'NOPE')).toBe('NOPE 10')
  })

  it('formats ride times in IST and rejects junk', () => {
    expect(formatRideTime('2026-01-03T01:00:00.000Z')).toMatch(
      /3 Jan,? 2026.*6:30.*IST$/i,
    )
    expect(formatRideTime('not a date')).toBeNull()
    expect(formatRideTime(null)).toBeNull()
  })

  it('humanises backend enums', () => {
    expect(humanizeEnum('LIKE_NEW')).toBe('Like new')
    expect(humanizeEnum('IN_PROGRESS')).toBe('In progress')
    expect(humanizeEnum(null)).toBeNull()
  })

  it('only shows invite codes that look like usernames', () => {
    expect(displayableInviteCode('sarah_rides')).toBe('sarah_rides')
    expect(displayableInviteCode('Free%20money%20click%20here')).toBeNull()
    expect(displayableInviteCode('x')).toBeNull()
  })

  it('truncates long descriptions on a word-ish boundary', () => {
    expect(truncate('a'.repeat(200), 20)).toHaveLength(20)
    expect(truncate('  short  text ')).toBe('short text')
  })
})
