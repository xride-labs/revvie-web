import { describe, expect, it } from 'vitest'

import {
  equalSplit,
  formatPaise,
  paiseToRupeesInput,
  rupeesToPaise,
  validateCustomSplits,
} from './money'

describe('rupeesToPaise', () => {
  it('parses whole and decimal rupees', () => {
    expect(rupeesToPaise('1250')).toBe(125000)
    expect(rupeesToPaise('1,250.5')).toBe(125050)
    expect(rupeesToPaise('₹ 0.05')).toBe(5)
  })
  it('rejects empty, negative and over-precise input', () => {
    expect(rupeesToPaise('')).toBeNull()
    expect(rupeesToPaise('-5')).toBeNull()
    expect(rupeesToPaise('1.234')).toBeNull()
    expect(rupeesToPaise('abc')).toBeNull()
  })
  it('round-trips with paiseToRupeesInput', () => {
    for (const p of [0, 5, 100, 125050, 999999]) {
      expect(rupeesToPaise(paiseToRupeesInput(p))).toBe(p)
    }
  })
})

describe('equalSplit', () => {
  it('splits evenly when it divides', () => {
    expect(equalSplit(90000, 2)).toEqual({ each: 30000, yours: 30000 })
  })
  it('leaves the remainder with the payer, never the riders', () => {
    const { each, yours } = equalSplit(100000, 2)
    expect(each).toBe(33333)
    expect(yours).toBe(33334)
    expect(each * 2 + yours).toBe(100000)
  })
  it('handles no riders', () => {
    expect(equalSplit(5000, 0)).toEqual({ each: 0, yours: 5000 })
  })
})

describe('validateCustomSplits', () => {
  it('accepts shares up to the total and reports your share', () => {
    const r = validateCustomSplits(100000, [
      { userId: 'a', amountPaise: 40000 },
      { userId: 'b', amountPaise: 60000 },
    ])
    expect(r).toEqual({
      ok: true,
      splits: [
        { userId: 'a', amountPaise: 40000 },
        { userId: 'b', amountPaise: 60000 },
      ],
      yours: 0,
    })
  })
  it('flags empty or zero shares', () => {
    const r = validateCustomSplits(100000, [
      { userId: 'a', amountPaise: null },
      { userId: 'b', amountPaise: 0 },
      { userId: 'c', amountPaise: 10 },
    ])
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.badUserIds).toEqual(['a', 'b'])
  })
  it('rejects shares above the total (backend rule)', () => {
    const r = validateCustomSplits(1000, [{ userId: 'a', amountPaise: 1001 }])
    expect(r.ok).toBe(false)
  })
})

describe('formatPaise', () => {
  it('drops paise when whole', () => {
    expect(formatPaise(125000)).toBe('₹1,250')
    expect(formatPaise(125050)).toBe('₹1,250.50')
  })
})
