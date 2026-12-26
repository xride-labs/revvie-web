import { describe, expect, it } from 'vitest'

import {
  LISTING_STATUS,
  REPORT_PRIORITY,
  RIDE_STATUS,
  canCancelRide,
  firstFieldErrors,
  formatDuration,
  formatMoney,
  formatPaise,
  fromLocalInput,
  humanize,
  plural,
  statusStyle,
  toLocalInput,
  totalOf,
} from './moderation'

describe('admin moderation helpers', () => {
  it('labels INACTIVE listings as hidden, never as flagged', () => {
    expect(statusStyle(LISTING_STATUS, 'INACTIVE').label).toBe('Hidden')
    expect(Object.values(LISTING_STATUS).map((s) => s.label)).not.toContain('Flagged')
  })

  it('looks statuses up case-insensitively and humanizes unknown ones', () => {
    expect(statusStyle(RIDE_STATUS, 'in_progress')).toEqual({
      label: 'In progress',
      tone: 'live',
    })
    expect(statusStyle(REPORT_PRIORITY, 'HIGH').label).toBe('High')
    expect(statusStyle(RIDE_STATUS, 'ON_HOLD')).toEqual({
      label: 'On hold',
      tone: 'neutral',
    })
    expect(statusStyle(RIDE_STATUS, null).label).toBe('—')
  })

  it('reads real totals from pagination and null on error', () => {
    expect(totalOf({ data: { pagination: { total: 312 } } })).toBe(312)
    expect(totalOf({ isError: true, data: { pagination: { total: 5 } } })).toBeNull()
    expect(totalOf({})).toBeUndefined()
  })

  it('formats money, paise and durations', () => {
    expect(formatMoney(125000, 'INR')).toBe('₹1,25,000')
    expect(formatMoney(null)).toBeNull()
    expect(formatPaise(500050)).toBe('₹5,001')
    expect(formatDuration(150)).toBe('2 h 30 min')
    expect(formatDuration(45)).toBe('45 min')
    expect(formatDuration(null)).toBeNull()
  })

  it('only offers cancel for rides that have not finished', () => {
    expect(canCancelRide('PLANNED')).toBe(true)
    expect(canCancelRide('IN_PROGRESS')).toBe(true)
    expect(canCancelRide('COMPLETED')).toBe(false)
    expect(canCancelRide('CANCELLED')).toBe(false)
  })

  it('round-trips datetime-local values', () => {
    const iso = new Date(2026, 11, 25, 18, 30).toISOString()
    const local = toLocalInput(iso)
    expect(local).toBe('2026-12-25T18:30')
    expect(fromLocalInput(local)).toBe(iso)
    expect(toLocalInput('not a date')).toBe('')
    expect(fromLocalInput('')).toBeNull()
  })

  it('flattens server field errors and pluralises', () => {
    expect(firstFieldErrors({ fieldErrors: { title: ['Too short', 'x'] } })).toEqual({
      title: 'Too short',
    })
    expect(firstFieldErrors(new Error('x'))).toBeUndefined()
    expect(humanize('PENDING_APPROVAL')).toBe('Pending approval')
    expect(plural(1, 'club')).toBe('1 club')
    expect(plural(3, 'business', 'businesses')).toBe('3 businesses')
  })
})
