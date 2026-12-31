import type { AppNotification } from './schemas'

/**
 * Where a notification leads in the club console. Only targets that have a real web page are
 * mapped; everything else (chat conversations, friendships, SOS, recovery) renders as plain
 * text because those flows live in the mobile app.
 */
export function notificationHref(
  n: Pick<AppNotification, 'relatedType' | 'relatedId'> &
    Partial<Pick<AppNotification, 'type' | 'title'>>,
): string | null {
  const id = n.relatedId?.trim()
  switch (n.relatedType?.toLowerCase()) {
    case 'ride':
      return id ? `/rides/${encodeURIComponent(id)}` : null
    case 'club': {
      if (!id) return null
      const club = `/clubs/${encodeURIComponent(id)}`
      // "New request to join …" goes to whoever answers it (the app reads the title too: a
      // declined rider's notice carries the same type).
      return n.type === 'CLUB_REQUEST' && /^new request/i.test(n.title ?? '')
        ? `${club}/manage?tab=requests`
        : club
    }
    case 'user':
      return id ? `/profile/${encodeURIComponent(id)}` : null
    case 'listing':
      return id ? `/marketplace/${encodeURIComponent(id)}` : null
    case 'event':
      return id ? `/events/${encodeURIComponent(id)}` : null
    case 'expense':
      return '/expenses'
    case 'business': {
      if (!id) return null
      // An inquiry is answered in Messages; team notices open the business itself.
      const page = /^new inquiry/i.test(n.title ?? '') ? 'messages' : 'dashboard'
      return `/brand/${page}?business=${encodeURIComponent(id)}`
    }
    default:
      return null
  }
}

const CATEGORY: { prefix: string; label: string }[] = [
  { prefix: 'RIDE_', label: 'Rides' },
  { prefix: 'CLUB_', label: 'Clubs' },
  { prefix: 'LISTING_', label: 'Marketplace' },
  { prefix: 'EVENT_', label: 'Events' },
  { prefix: 'EXPENSE_', label: 'Expenses' },
  { prefix: 'FRIEND_', label: 'Social' },
  { prefix: 'BUSINESS_', label: 'Brand' },
]

const EXACT: Record<string, string> = {
  MESSAGE: 'Messages',
  FOLLOW: 'Social',
  COMMENT: 'Social',
  LIKE: 'Social',
  SOS_ALERT: 'Safety',
  BADGE_EARNED: 'Achievements',
  SYSTEM_ALERT: 'Revvie',
}

/** Short category for the row kicker, from the backend `NotificationType`. */
export function notificationCategory(type: string): string {
  const t = type.toUpperCase()
  if (EXACT[t]) return EXACT[t]
  return CATEGORY.find((c) => t.startsWith(c.prefix))?.label ?? 'Update'
}

/** "Just now", "5 min ago", "3 h ago", "2 days ago", then a date. */
export function formatRelativeTime(iso: string, now: Date = new Date()): string {
  const then = new Date(iso)
  const ms = now.getTime() - then.getTime()
  if (Number.isNaN(ms)) return ''
  const min = Math.floor(ms / 60_000)
  if (min < 1) return 'Just now'
  if (min < 60) return `${min} min ago`
  const h = Math.floor(min / 60)
  if (h < 24) return `${h} h ago`
  const d = Math.floor(h / 24)
  if (d < 7) return d === 1 ? 'Yesterday' : `${d} days ago`
  return then.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    ...(then.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}),
  })
}
