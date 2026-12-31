import { describe, expect, it } from 'vitest'

import {
  FILTERABLE_NOTIFICATION_TYPES,
  deliveryLabel,
  notificationTypeLabel,
} from './notification-types'

describe('notification types', () => {
  it('offers the current types, safety ones included, and no stale names', () => {
    const offered = FILTERABLE_NOTIFICATION_TYPES as readonly string[]
    for (const type of ['SOS_ALERT', 'CLUB_REQUEST', 'RIDE_REQUEST', 'EVENT_INVITE']) {
      expect(offered).toContain(type)
    }
    // Not in the NotificationType enum: the API refuses them.
    for (const stale of ['CLUB_JOIN_REQUEST', 'MARKETPLACE_MESSAGE', 'RIDE_JOIN_ACCEPTED']) {
      expect(offered).not.toContain(stale)
    }
    expect(new Set(offered).size).toBe(offered.length)
  })

  it('labels known types and humanises unknown ones', () => {
    expect(notificationTypeLabel('SOS_ALERT')).toBe('SOS alert')
    expect(notificationTypeLabel('BRAND_NEW_THING')).toBe('Brand new thing')
    expect(notificationTypeLabel('')).toBe('—')
  })

  it('describes delivery channels in words', () => {
    expect(deliveryLabel({ sentViaPush: true, sentViaEmail: true })).toBe('Push and email')
    expect(deliveryLabel({ sentViaPush: true, sentViaEmail: false })).toBe('Push')
    expect(deliveryLabel({ sentViaPush: false, sentViaEmail: true })).toBe('Email')
    expect(deliveryLabel({ sentViaPush: false, sentViaEmail: false })).toBe('In app only')
  })
})
