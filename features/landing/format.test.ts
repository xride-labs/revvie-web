import { describe, expect, it } from 'vitest'

import {
  formatEventWhen,
  formatListingPrice,
  humanizeEnum,
  isoOrUndefined,
} from './format'

describe('formatEventWhen', () => {
  it('formats in IST regardless of the server timezone, and says so', () => {
    // 01:00 UTC is 06:30 IST on the same day.
    expect(formatEventWhen('2027-01-10T01:00:00.000Z')).toBe('Sun 10 Jan · 6:30 am IST')
  })

  it('rolls over to the next day in IST', () => {
    // 20:00 UTC on 9 Jan is 01:30 IST on 10 Jan.
    expect(formatEventWhen('2027-01-09T20:00:00.000Z')).toBe('Sun 10 Jan · 1:30 am IST')
  })

  it('returns null for missing or invalid input', () => {
    expect(formatEventWhen(null)).toBeNull()
    expect(formatEventWhen('')).toBeNull()
    expect(formatEventWhen('not a date')).toBeNull()
  })
})

describe('isoOrUndefined', () => {
  it('passes valid ISO strings through and drops invalid ones', () => {
    expect(isoOrUndefined('2027-01-10T01:00:00.000Z')).toBe('2027-01-10T01:00:00.000Z')
    expect(isoOrUndefined('nope')).toBeUndefined()
    expect(isoOrUndefined(undefined)).toBeUndefined()
  })
})

describe('formatListingPrice', () => {
  it('formats INR with Indian grouping and no invented decimals', () => {
    expect(formatListingPrice(125000, 'INR')).toBe('₹1,25,000')
  })

  it('keeps real decimals', () => {
    expect(formatListingPrice(2999.5, 'INR')).toBe('₹2,999.50')
  })

  it('falls back to the code for an unknown currency', () => {
    expect(formatListingPrice(40, 'XYZQ')).toBe('XYZQ 40')
  })
})

describe('humanizeEnum', () => {
  it('turns backend enums into sentence case', () => {
    expect(humanizeEnum('TRACK_DAY')).toBe('Track day')
    expect(humanizeEnum('MEETUP')).toBe('Meetup')
  })

  it('returns null for empty values', () => {
    expect(humanizeEnum(null)).toBeNull()
    expect(humanizeEnum('')).toBeNull()
    expect(humanizeEnum('__')).toBeNull()
  })
})
