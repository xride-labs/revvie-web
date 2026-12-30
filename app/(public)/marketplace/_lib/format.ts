/**
 * Formatting shared by the marketplace pages. Dates use a fixed time zone so the server
 * render and the browser agree (no hydration mismatch around midnight).
 */

const TIME_ZONE = 'Asia/Kolkata'

export function formatPrice(amount: number, currency = 'INR'): string {
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount)
  } catch {
    // An unknown ISO code from an old listing: show the number with the raw code.
    return `${currency} ${Math.round(amount).toLocaleString('en-IN')}`
  }
}

export function formatListedDate(iso: string): string | null {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: TIME_ZONE,
  })
}

/** "1 rider", "3 riders". */
export function countLabel(count: number, singular: string, plural = `${singular}s`) {
  return `${count.toLocaleString('en-IN')} ${count === 1 ? singular : plural}`
}

/** Joins the defined parts with " · " (01 §4.7: metadata is plain text, not chips). */
export function metaLine(...parts: Array<string | null | undefined | false>): string {
  return parts.filter(Boolean).join(' · ')
}

/** Listing coordinates are rounded to about a kilometre, so finer figures would be noise. */
export function formatDistance(km: number | undefined): string | null {
  if (km === undefined) return null
  return km < 1 ? 'Under 1 km' : `${Math.round(km).toLocaleString('en-IN')} km`
}

/** Trims text for meta descriptions at a word boundary. */
export function truncate(text: string, max: number): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= max) return clean
  const cut = clean.slice(0, max - 1)
  const lastSpace = cut.lastIndexOf(' ')
  return `${(lastSpace > max * 0.5 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`
}
