/**
 * Small shared helpers for the admin content pages (clubs, rides, marketplace, brands,
 * approvals, reports, events). Pure functions only, so they are unit-tested.
 */
import type { BadgeTone } from '@/components/ui/badge'

export const PAGE_SIZE = 20

const dateFmt = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})
const dateTimeFmt = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

function valid(value: string | null | undefined): Date | null {
  if (!value) return null
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? null : d
}

/** "25 Dec 2026", or null for a missing/unparseable date (KeyValueList shows "—"). */
export function formatDate(value: string | null | undefined): string | null {
  const d = valid(value)
  return d ? dateFmt.format(d) : null
}

export function formatDateTime(value: string | null | undefined): string | null {
  const d = valid(value)
  return d ? dateTimeFmt.format(d) : null
}

/** Money in the record's own currency (listings carry `currency`, default INR). */
export function formatMoney(
  amount: number | null | undefined,
  currency = 'INR',
): string | null {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return null
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount)
  } catch {
    return `${amount.toLocaleString('en-IN')} ${currency}`
  }
}

/** Campaign budgets and discount amounts are stored in paise. */
export function formatPaise(paise: number | null | undefined): string | null {
  if (paise === null || paise === undefined) return null
  return formatMoney(paise / 100, 'INR')
}

export function formatCount(n: number | null | undefined): string | null {
  return n === null || n === undefined ? null : n.toLocaleString('en-IN')
}

/** "In progress" from "IN_PROGRESS"; sentence case for any SCREAMING_SNAKE enum. */
export function humanize(value: string | null | undefined): string {
  if (!value) return '—'
  const words = value.replace(/[_-]+/g, ' ').trim().toLowerCase()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

export interface StatusStyle {
  label: string
  tone: BadgeTone
}

/** Ride status. "In progress" is the one genuinely live state, so it gets the live tone. */
export const RIDE_STATUS: Record<string, StatusStyle> = {
  PLANNED: { label: 'Planned', tone: 'info' },
  IN_PROGRESS: { label: 'In progress', tone: 'live' },
  PAUSED: { label: 'Paused', tone: 'warning' },
  COMPLETED: { label: 'Completed', tone: 'neutral' },
  CANCELLED: { label: 'Cancelled', tone: 'danger' },
}

/**
 * Listing status. `INACTIVE` is "hidden" (taken off the marketplace by the seller or an
 * admin); it is not a flag or a report, so it is never labelled "Flagged".
 */
export const LISTING_STATUS: Record<string, StatusStyle> = {
  ACTIVE: { label: 'Active', tone: 'neutral' },
  SOLD: { label: 'Sold', tone: 'info' },
  INACTIVE: { label: 'Hidden', tone: 'warning' },
  DRAFT: { label: 'Draft', tone: 'neutral' },
}

export const BUSINESS_STATUS: Record<string, StatusStyle> = {
  PENDING: { label: 'Draft', tone: 'neutral' },
  SUBMITTED: { label: 'Awaiting review', tone: 'warning' },
  APPROVED: { label: 'Approved', tone: 'neutral' },
  REJECTED: { label: 'Rejected', tone: 'danger' },
}

export const CAMPAIGN_STATUS: Record<string, StatusStyle> = {
  DRAFT: { label: 'Draft', tone: 'neutral' },
  PENDING_APPROVAL: { label: 'Awaiting review', tone: 'warning' },
  ACTIVE: { label: 'Running', tone: 'live' },
  PAUSED: { label: 'Paused', tone: 'warning' },
  COMPLETED: { label: 'Ended', tone: 'neutral' },
  REJECTED: { label: 'Rejected', tone: 'danger' },
}

/** Report workflow values the backend accepts (`updateReportSchema`), stored lowercase. */
export const REPORT_STATUSES = [
  'pending',
  'investigating',
  'resolved',
  'dismissed',
] as const
export type ReportStatus = (typeof REPORT_STATUSES)[number]

export const REPORT_STATUS: Record<string, StatusStyle> = {
  pending: { label: 'Pending', tone: 'warning' },
  investigating: { label: 'Investigating', tone: 'info' },
  resolved: { label: 'Resolved', tone: 'neutral' },
  dismissed: { label: 'Dismissed', tone: 'neutral' },
}

export const REPORT_PRIORITIES = ['critical', 'high', 'medium', 'low'] as const

export const REPORT_PRIORITY: Record<string, StatusStyle> = {
  critical: { label: 'Critical', tone: 'danger' },
  high: { label: 'High', tone: 'danger' },
  medium: { label: 'Medium', tone: 'warning' },
  low: { label: 'Low', tone: 'neutral' },
}

/** Look up a status style case-insensitively; unknown values render as neutral text. */
export function statusStyle(
  map: Record<string, StatusStyle>,
  value: string | null | undefined,
): StatusStyle {
  if (!value) return { label: '—', tone: 'neutral' }
  return (
    map[value] ??
    map[value.toUpperCase()] ??
    map[value.toLowerCase()] ?? {
      label: humanize(value),
      tone: 'neutral',
    }
  )
}

/** `pagination.total` of a one-row query, or null while it can't be known (StatCard → "—"). */
export function totalOf(q: {
  isError?: boolean
  data?: { pagination?: { total?: number } }
}): number | null | undefined {
  if (q.isError) return null
  return q.data?.pagination?.total
}

/** Server field errors (`fieldErrors: {field: [msg]}`) flattened to the first message each. */
export function firstFieldErrors(
  err: unknown,
): Record<string, string | undefined> | undefined {
  const fe = (err as { fieldErrors?: Record<string, string[] | undefined> } | undefined)
    ?.fieldErrors
  if (!fe) return undefined
  return Object.fromEntries(Object.entries(fe).map(([k, v]) => [k, v?.[0]]))
}

/** A `datetime-local` input value ("2026-12-25T18:30") from an ISO string, in local time. */
export function toLocalInput(iso: string | null | undefined): string {
  const d = valid(iso)
  if (!d) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** ISO string from a `datetime-local` value, or null when empty/invalid. */
export function fromLocalInput(value: string): string | null {
  if (!value) return null
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}

/** Sensible plural for toasts: plural(3, 'club') → "3 clubs". */
export function plural(n: number, word: string, pluralWord = `${word}s`): string {
  return `${n.toLocaleString('en-IN')} ${n === 1 ? word : pluralWord}`
}

/** "2 h 30 min" from minutes; null when unknown. */
export function formatDuration(minutes: number | null | undefined): string | null {
  if (minutes === null || minutes === undefined || Number.isNaN(minutes)) return null
  const h = Math.floor(minutes / 60)
  const m = Math.round(minutes % 60)
  return h > 0 ? `${h} h ${m} min` : `${m} min`
}

/** A ride can be cancelled by an admin until it has finished or was already cancelled. */
export function canCancelRide(status: string): boolean {
  return status !== 'CANCELLED' && status !== 'COMPLETED'
}
