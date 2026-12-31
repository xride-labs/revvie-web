/**
 * Notification types the admin log can filter by: every value of the backend's
 * `NotificationType` enum, which its query validator now reads directly.
 */
export const FILTERABLE_NOTIFICATION_TYPES = [
  'SOS_ALERT',
  'SYSTEM_ALERT',
  'RIDE_INVITE',
  'RIDE_REQUEST',
  'RIDE_JOINED',
  'RIDE_REMINDER',
  'RIDE_STARTED',
  'RIDE_COMPLETED',
  'RIDE_CANCELLED',
  'CLUB_INVITE',
  'CLUB_REQUEST',
  'EVENT_INVITE',
  'EVENT_REMINDER',
  'BOOKING_REQUEST',
  'BOOKING_UPDATE',
  'BOOKING_REMINDER',
  'LISTING_OFFER',
  'LISTING_INTERESTED',
  'LISTING_SOLD',
  'EXPENSE_SPLIT_REQUEST',
  'EXPENSE_SETTLED',
  'MESSAGE',
  'FOLLOW',
  'COMMENT',
  'LIKE',
  'FRIEND_REQUEST',
  'FRIEND_ACCEPTED',
  'BADGE_EARNED',
  'BUSINESS_APPROVED',
  'BUSINESS_REJECTED',
] as const

const LABELS: Record<string, string> = {
  RIDE_INVITE: 'Ride invite',
  RIDE_JOINED: 'Ride joined',
  RIDE_COMPLETED: 'Ride completed',
  RIDE_REMINDER: 'Ride reminder',
  RIDE_STARTED: 'Ride started',
  RIDE_CANCELLED: 'Ride cancelled',
  RIDE_REQUEST: 'Ride join request',
  CLUB_INVITE: 'Club invite',
  CLUB_REQUEST: 'Club join request',
  LISTING_OFFER: 'Listing offer',
  LISTING_INTERESTED: 'Listing interest',
  LISTING_SOLD: 'Listing sold',
  MESSAGE: 'Message',
  FOLLOW: 'New follower',
  COMMENT: 'Comment',
  LIKE: 'Like',
  FRIEND_REQUEST: 'Friend request',
  FRIEND_ACCEPTED: 'Friend accepted',
  EVENT_INVITE: 'Event invite',
  EVENT_REMINDER: 'Event reminder',
  SOS_ALERT: 'SOS alert',
  BADGE_EARNED: 'Badge earned',
  BUSINESS_APPROVED: 'Business approved',
  BUSINESS_REJECTED: 'Business rejected',
  SYSTEM_ALERT: 'System alert',
  EXPENSE_SPLIT_REQUEST: 'Expense split request',
  EXPENSE_SETTLED: 'Expense settled',
  BOOKING_REQUEST: 'Booking request',
  BOOKING_UPDATE: 'Booking update',
  BOOKING_REMINDER: 'Booking reminder',
}

/** "RIDE_INVITE" → "Ride invite"; unknown types are humanised rather than hidden. */
export function notificationTypeLabel(type: string): string {
  if (LABELS[type]) return LABELS[type]
  const words = type.toLowerCase().replace(/_/g, ' ').trim()
  return words ? words[0].toUpperCase() + words.slice(1) : '—'
}

/** Delivery channels as plain text: "Push and email", "Push", "In app only". */
export function deliveryLabel(n: { sentViaPush: boolean; sentViaEmail: boolean }): string {
  if (n.sentViaPush && n.sentViaEmail) return 'Push and email'
  if (n.sentViaPush) return 'Push'
  if (n.sentViaEmail) return 'Email'
  return 'In app only'
}
