/**
 * Formatting for the marketing teasers. Pure and timezone-explicit: the page renders on a
 * UTC server, but Revvie's public events are in India, so dates are shown in IST and say so.
 */

const IST = 'Asia/Kolkata'

/** "Sat 10 Jan · 6:30 am IST", or null for a missing / invalid date. */
export function formatEventWhen(iso: string | null | undefined): string | null {
  if (!iso) return null
  const t = Date.parse(iso)
  if (Number.isNaN(t)) return null
  const d = new Date(t)
  const day = new Intl.DateTimeFormat('en-IN', {
    timeZone: IST,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
    .formatToParts(d)
    .filter((p) => p.type !== 'literal')
    .map((p) => p.value)
    .join(' ')
  const time = new Intl.DateTimeFormat('en-IN', {
    timeZone: IST,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
    .format(d)
    .replace(/\s+/g, ' ')
    .toLowerCase()
  return `${day} · ${time} IST`
}

/** Machine-readable value for <time dateTime>. */
export function isoOrUndefined(iso: string | null | undefined): string | undefined {
  if (!iso) return undefined
  return Number.isNaN(Date.parse(iso)) ? undefined : iso
}

/** "₹12,500" for INR, "USD 40" style for anything Intl does not know. Never invents decimals. */
export function formatListingPrice(price: number, currency: string): string {
  const code = (currency || 'INR').toUpperCase()
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: code,
      maximumFractionDigits: Number.isInteger(price) ? 0 : 2,
    }).format(price)
  } catch {
    return `${code} ${price.toLocaleString('en-IN')}`
  }
}

/** "TRACK_DAY" -> "Track day". Returns null for empty input. */
export function humanizeEnum(value: string | null | undefined): string | null {
  if (!value) return null
  const words = value.replace(/[_-]+/g, ' ').trim().toLowerCase()
  if (!words) return null
  return words.charAt(0).toUpperCase() + words.slice(1)
}
