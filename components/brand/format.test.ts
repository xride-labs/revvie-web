import { describe, expect, it } from 'vitest'

import {
  clickThroughRate,
  dateInputToIso,
  formatCount,
  formatDateRange,
  formatPaise,
  formatPercent,
  formatRupees,
  humanizeEnum,
  toDateInputValue,
} from './format'

describe('money and counts', () => {
  it('formats paise as rupees and shows a dash for unknown values', () => {
    expect(formatPaise(99900)).toBe('₹999')
    expect(formatPaise(12345)).toBe('₹123.45')
    expect(formatPaise(null)).toBe('—')
    expect(formatRupees(undefined)).toBe('—')
    expect(formatRupees(150000)).toBe('₹1,50,000')
  })

  it('writes paise in full, and a range inside one day as one date', () => {
    expect(formatPaise(49950)).toBe('₹499.50')
    expect(formatDateRange('2027-02-01T00:00:00', '2027-02-01T23:59:59')).toBe(
      '1 Feb 2027',
    )
  })

  it('keeps real zeros and groups thousands the Indian way', () => {
    expect(formatCount(0)).toBe('0')
    expect(formatCount(1234567)).toBe('12,34,567')
    expect(formatCount(Number.NaN)).toBe('—')
  })
})

describe('clickThroughRate', () => {
  it('is null without impressions instead of a fake 0%', () => {
    expect(clickThroughRate(0, 0)).toBeNull()
    expect(formatPercent(clickThroughRate(3, 0))).toBe('—')
  })

  it('computes clicks per impression in percent', () => {
    expect(clickThroughRate(5, 200)).toBe(2.5)
    expect(formatPercent(clickThroughRate(1, 3), 2)).toBe('33.33%')
  })
})

describe('date inputs', () => {
  it('round-trips a local calendar day', () => {
    const start = dateInputToIso('2026-12-31', 'start')!
    expect(toDateInputValue(start)).toBe('2026-12-31')
    const end = dateInputToIso('2026-12-31', 'end')!
    expect(toDateInputValue(end)).toBe('2026-12-31')
    expect(new Date(end).getTime()).toBeGreaterThan(new Date(start).getTime())
  })

  it('rejects malformed input', () => {
    expect(dateInputToIso('')).toBeNull()
    expect(dateInputToIso('31/12/2026')).toBeNull()
    expect(toDateInputValue('not a date')).toBe('')
  })
})

describe('humanizeEnum', () => {
  it('turns API enums into sentence case', () => {
    expect(humanizeEnum('PENDING_APPROVAL')).toBe('Pending approval')
    expect(humanizeEnum(null)).toBe('—')
  })
})
