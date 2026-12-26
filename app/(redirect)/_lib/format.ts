/** Formatting for share previews. Pure (no server-only imports) so it can be unit tested. */

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n.toLocaleString('en-IN')} ${n === 1 ? one : many}`
}

export function formatPrice(price: number, currency: string): string {
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(price)
  } catch {
    return `${currency} ${price.toLocaleString('en-IN')}`
  }
}

/** "Sat, 3 Jan, 2026, 6:30 am IST" — share pages are rendered on the server, so pin the zone. */
export function formatRideTime(iso: string | null | undefined): string | null {
  if (!iso) return null
  const t = Date.parse(iso)
  if (Number.isNaN(t)) return null
  const text = new Date(t).toLocaleString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  })
  return `${text} IST`
}

/** Backend enums like "LIKE_NEW" -> "Like new". */
export function humanizeEnum(value: string | null | undefined): string | null {
  if (!value) return null
  const words = value.replace(/[_-]+/g, ' ').trim().toLowerCase()
  return words ? words[0].toUpperCase() + words.slice(1) : null
}

/** Invite codes are the inviter's username; only show them when they look like one. */
export function displayableInviteCode(code: string): string | null {
  const decoded = (() => {
    try {
      return decodeURIComponent(code)
    } catch {
      return code
    }
  })()
  return /^[a-z0-9._]{2,30}$/i.test(decoded) ? decoded : null
}

/** Trim long descriptions for OG tags (search engines cut at ~160). */
export function truncate(text: string, max = 160): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  return clean.length <= max ? clean : `${clean.slice(0, max - 1).trimEnd()}…`
}
