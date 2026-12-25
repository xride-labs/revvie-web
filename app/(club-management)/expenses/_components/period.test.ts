import { describe, expect, it } from 'vitest'

import { periodParams, recentPeriods } from './period'

describe('expense periods', () => {
  it('maps a month to API params', () => {
    expect(periodParams('all')).toEqual({})
    expect(periodParams('2026-03')).toEqual({ year: 2026, month: 3 })
  })
  it('lists the last 12 months newest first, across a year boundary', () => {
    const list = recentPeriods(new Date(2026, 1, 15))
    expect(list[0]).toBe('2026-02')
    expect(list[1]).toBe('2026-01')
    expect(list[2]).toBe('2025-12')
    expect(list).toHaveLength(12)
  })
})
