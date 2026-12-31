import { describe, expect, it } from 'vitest'

import {
  EMPTY_DISCOUNT_FORM,
  discountState,
  toDiscountPayload,
  validateDiscountForm,
} from './discount-form'

describe('discount form', () => {
  const base = {
    ...EMPTY_DISCOUNT_FORM,
    title: 'Winter sale',
    validFrom: '2027-01-01',
    validUntil: '2027-01-10',
  }

  it('requires a whole percentage between 1 and 100', () => {
    expect(validateDiscountForm({ ...base, percentOff: '0' }).percentOff).toBeTruthy()
    expect(validateDiscountForm({ ...base, percentOff: '12.5' }).percentOff).toBeTruthy()
    expect(validateDiscountForm({ ...base, percentOff: '101' }).percentOff).toBeTruthy()
    expect(validateDiscountForm({ ...base, percentOff: '20' })).toEqual({})
  })

  it('clears the other value when the type changes', () => {
    const p = toDiscountPayload({ ...base, kind: 'amount', amountOff: '499.5', percentOff: '20' })
    expect(p.percentOff).toBeNull()
    expect(p.amountOffPaise).toBe(49950)
  })

  it('upper-cases codes and sends null for an empty code', () => {
    expect(toDiscountPayload({ ...base, percentOff: '10', code: ' winter10 ' }).code).toBe('WINTER10')
    expect(toDiscountPayload({ ...base, percentOff: '10', code: '' }).code).toBeNull()
    expect(validateDiscountForm({ ...base, percentOff: '10', code: 'TWO WORDS' }).code).toBeTruthy()
  })

  it('never sends isFeatured: staff choose featured offers, so an edit leaves it alone', () => {
    expect(toDiscountPayload({ ...base, percentOff: '10' })).not.toHaveProperty('isFeatured')
  })

  it('derives scheduled, running and ended from the dates', () => {
    const now = new Date('2027-01-05T12:00:00Z').getTime()
    expect(discountState({ validFrom: '2027-01-06T00:00:00Z', validUntil: '2027-01-09T00:00:00Z' }, now)).toBe('scheduled')
    expect(discountState({ validFrom: '2027-01-01T00:00:00Z', validUntil: '2027-01-09T00:00:00Z' }, now)).toBe('running')
    expect(discountState({ validFrom: '2026-12-01T00:00:00Z', validUntil: '2027-01-01T00:00:00Z' }, now)).toBe('ended')
  })
})
