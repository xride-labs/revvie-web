import { describe, expect, it } from 'vitest'

import {
  FILTERABLE_NOTIFICATION_TYPES,
  deliveryLabel,
  notificationTypeLabel,
} from './notification-types'

describe('notification types', () => {
  it('only offers filters the backend validator and enum both accept', () => {
    // Accepted by adminNotificationsQuerySchema but missing from the NotificationType enum:
    // filtering by them makes Prisma throw, so they must never be offered.
    for (const stale of ['CLUB_JOIN_REQUEST', 'MARKETPLACE_MESSAGE', 'RIDE_JOIN_ACCEPTED']) {
      expect(FILTERABLE_NOTIFICATION_TYPES as readonly string[]).not.toContain(stale)
    }
    expect(new Set(FILTERABLE_NOTIFICATION_TYPES).size).toBe(FILTERABLE_NOTIFICATION_TYPES.length)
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
