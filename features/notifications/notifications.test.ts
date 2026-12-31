import { describe, expect, it } from 'vitest'

import fixture from './__fixtures__/notifications.json'
import { formatRelativeTime, notificationCategory, notificationHref } from './present'
import { notificationListSchema, unreadCountSchema } from './schemas'

describe('notification schemas', () => {
  it('parses a GET /notifications payload (paginated envelope)', () => {
    const result = notificationListSchema.safeParse(fixture)
    expect(result.success, JSON.stringify(result.error?.issues, null, 2)).toBe(true)
    expect(result.data?.pagination.total).toBe(2)
    expect(result.data?.items[1].message).toBeNull()
  })

  it('parses the unread count', () => {
    expect(unreadCountSchema.parse({ unread: 4 }).unread).toBe(4)
    expect(unreadCountSchema.safeParse({ unread: -1 }).success).toBe(false)
  })
})

describe('notificationHref', () => {
  it('links only to pages that exist on the web', () => {
    expect(notificationHref({ relatedType: 'ride', relatedId: 'r1' })).toBe('/rides/r1')
    expect(notificationHref({ relatedType: 'club', relatedId: 'c1' })).toBe('/clubs/c1')
    expect(notificationHref({ relatedType: 'user', relatedId: 'u1' })).toBe('/profile/u1')
    expect(notificationHref({ relatedType: 'expense', relatedId: 'e1' })).toBe('/expenses')
    expect(
      notificationHref({ relatedType: 'business', relatedId: 'b1', title: 'New inquiry: Fit' }),
    ).toBe('/brand/messages?business=b1')
    expect(notificationHref({ relatedType: 'business', relatedId: 'b1' })).toBe(
      '/brand/dashboard?business=b1',
    )
    expect(notificationHref({ relatedType: 'conversation', relatedId: 'x' })).toBeNull()
    expect(notificationHref({ relatedType: 'ride', relatedId: null })).toBeNull()
    expect(notificationHref({ relatedType: null, relatedId: 'x' })).toBeNull()
  })

  it('opens the request queue for a join request, the club page for the answer', () => {
    const about = { relatedType: 'club', relatedId: 'c1', type: 'CLUB_REQUEST' }
    expect(notificationHref({ ...about, title: 'New request to join Night Owls' })).toBe(
      '/clubs/c1/manage?tab=requests',
    )
    expect(
      notificationHref({ ...about, title: 'Your request to join Night Owls was declined' }),
    ).toBe('/clubs/c1')
  })
})

describe('notificationCategory', () => {
  it('maps backend types to a short category', () => {
    expect(notificationCategory('RIDE_REMINDER')).toBe('Rides')
    expect(notificationCategory('CLUB_REQUEST')).toBe('Clubs')
    expect(notificationCategory('FOLLOW')).toBe('Social')
    expect(notificationCategory('SOS_ALERT')).toBe('Safety')
    expect(notificationCategory('SOMETHING_NEW')).toBe('Update')
  })
})

describe('formatRelativeTime', () => {
  const now = new Date('2026-12-25T12:00:00.000Z')
  it('formats recent times', () => {
    expect(formatRelativeTime('2026-12-25T11:59:40.000Z', now)).toBe('Just now')
    expect(formatRelativeTime('2026-12-25T11:55:00.000Z', now)).toBe('5 min ago')
    expect(formatRelativeTime('2026-12-25T09:00:00.000Z', now)).toBe('3 h ago')
    expect(formatRelativeTime('2026-12-24T09:00:00.000Z', now)).toBe('Yesterday')
    expect(formatRelativeTime('2026-12-22T09:00:00.000Z', now)).toBe('3 days ago')
  })
  it('returns empty text for an invalid date', () => {
    expect(formatRelativeTime('nope', now)).toBe('')
  })
})
