import type { AdminReportRecord } from '@/entities/admin/model'

export interface ReportTarget {
  /** "Ride", "Club"... for the target column. */
  kind: string
  /** Where an admin can look at the reported thing, or null when the web has no page for it. */
  href: string | null
  linkLabel: string | null
}

const KIND_LABEL: Record<string, string> = {
  post: 'Post',
  comment: 'Comment',
  ride: 'Ride',
  club: 'Club',
  listing: 'Listing',
  user: 'Rider',
  message: 'Message',
  event: 'Event',
}

/**
 * Where to look at a reported item. Rides and clubs open in the console, listings and events
 * on their public pages, riders in the admin user panel. Posts, comments and messages have no
 * web page: the review dialog shows and removes posts and comments itself.
 */
export function reportTarget(
  report: Pick<AdminReportRecord, 'type' | 'reportedItem'>,
): ReportTarget {
  const kind = (report.reportedItem?.type || report.type || '').toLowerCase()
  const id = report.reportedItem?.id ?? ''
  const label =
    KIND_LABEL[kind] ?? (kind ? kind.charAt(0).toUpperCase() + kind.slice(1) : 'Item')
  if (!id) return { kind: label, href: null, linkLabel: null }
  const enc = encodeURIComponent(id)
  switch (kind) {
    case 'ride':
      return { kind: label, href: `/rides/${enc}`, linkLabel: 'Open ride' }
    case 'club':
      return { kind: label, href: `/clubs/${enc}`, linkLabel: 'Open club' }
    case 'listing':
      return { kind: label, href: `/marketplace/${enc}`, linkLabel: 'Open listing' }
    case 'event':
      return { kind: label, href: `/events/${enc}`, linkLabel: 'Open event' }
    case 'user':
      return { kind: label, href: `/admin/users?user=${enc}`, linkLabel: 'Open rider' }
    default:
      return { kind: label, href: null, linkLabel: null }
  }
}

/**
 * The backend names non-post targets "Reported <type>" (it doesn't look the item up), so that
 * text says nothing; show it only when it is a real name (post text, or a future lookup).
 */
export function reportTargetName(
  report: Pick<AdminReportRecord, 'type' | 'reportedItem'>,
): string | null {
  const name = report.reportedItem?.name?.trim()
  if (!name) return null
  if (/^Reported \w+$/.test(name)) return null
  return name
}
