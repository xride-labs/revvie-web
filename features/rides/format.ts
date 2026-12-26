import type { RideStatus } from '@/entities/ride/model'

/** Badge tone + label per ride status. Live (in progress) is the only green; it is live. */
export const RIDE_STATUS_META: Record<
  RideStatus,
  { label: string; tone: 'brand' | 'live' | 'neutral' | 'warning' | 'info' | 'danger' }
> = {
  PLANNED: { label: 'Planned', tone: 'info' },
  IN_PROGRESS: { label: 'Live', tone: 'live' },
  PAUSED: { label: 'Paused', tone: 'warning' },
  COMPLETED: { label: 'Completed', tone: 'neutral' },
  CANCELLED: { label: 'Cancelled', tone: 'danger' },
}

const LOCALE = 'en-IN'

function toDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null
  const d = value instanceof Date ? value : new Date(value)
  return Number.isNaN(d.getTime()) ? null : d
}

/** "Sat, 4 Jan" (adds the year when it is not this year). */
export function formatShortDate(value: string | Date | null | undefined, now = new Date()): string {
  const d = toDate(value)
  if (!d) return '—'
  return d.toLocaleDateString(LOCALE, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(d.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}),
  })
}

/** "Saturday, 4 January 2027" */
export function formatLongDate(value: string | Date | null | undefined): string {
  const d = toDate(value)
  if (!d) return '—'
  return d.toLocaleDateString(LOCALE, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

/** "6:30 am" */
export function formatTime(value: string | Date | null | undefined): string {
  const d = toDate(value)
  if (!d) return '—'
  return d.toLocaleTimeString(LOCALE, { hour: 'numeric', minute: '2-digit' })
}

/** Minutes -> "2 h 15 min" / "45 min". Null/0/negative -> null (unknown, render "—"). */
export function formatDurationMinutes(minutes: number | null | undefined): string | null {
  if (minutes === null || minutes === undefined || !Number.isFinite(minutes) || minutes <= 0) {
    return null
  }
  const total = Math.round(minutes)
  const h = Math.floor(total / 60)
  const m = total % 60
  if (h === 0) return `${m} min`
  return m === 0 ? `${h} h` : `${h} h ${m} min`
}

/** Kilometres with at most one decimal: 85 -> "85", 12.345 -> "12.3". */
export function formatKm(km: number | null | undefined): string | null {
  if (km === null || km === undefined || !Number.isFinite(km) || km <= 0) return null
  return km >= 100 ? Math.round(km).toLocaleString(LOCALE) : String(Math.round(km * 10) / 10)
}

/** Value for a `datetime-local` input in the browser's time zone. */
export function toDateTimeLocalValue(value: string | Date | null | undefined): string {
  const d = toDate(value)
  if (!d) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
