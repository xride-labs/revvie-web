/**
 * Safe readers for anything the model or the server put in a chat block. Chat content crosses a
 * network boundary and is partly model-written, so every renderer coerces through these instead of
 * trusting field types.
 */

export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger'

export const TONES: readonly Tone[] = ['neutral', 'info', 'success', 'warning', 'danger']

export const asTone = (v: unknown): Tone => (TONES.includes(v as Tone) ? (v as Tone) : 'neutral')

/** Text coercion: strings are clipped, numbers/booleans stringified, anything else is "". */
export function asText(v: unknown, max = 2000): string {
  if (v === null || v === undefined) return ''
  if (typeof v === 'string') return v.length > max ? `${v.slice(0, max - 1)}…` : v
  if (typeof v === 'number' || typeof v === 'boolean') return String(v)
  return ''
}

export const asNumber = (v: unknown, fallback = 0): number => {
  const n =
    typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN
  return Number.isFinite(n) ? n : fallback
}

export const isHttps = (u: unknown): u is string => {
  if (typeof u !== 'string') return false
  try {
    return new URL(u).protocol === 'https:'
  } catch {
    return false
  }
}

export const isRecord = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v)

/** First `max` entries of an array, or [] for anything else. */
export const arr = <T = unknown>(v: unknown, max = 50): T[] =>
  Array.isArray(v) ? (v.slice(0, max) as T[]) : []

/** Plain objects only: null, strings and nested arrays from a sloppy model are dropped. */
export const objs = (v: unknown, max = 50): Array<Record<string, unknown>> =>
  arr(v, max).filter(isRecord)

/** Host of an https URL, shown next to links so a label can never hide where it goes. */
export function linkHost(url: string): string {
  try {
    return new URL(url).host
  } catch {
    return ''
  }
}

/** Hosts the backend itself takes pictures from (Wikimedia Commons, our CDN, Google avatars). */
const TRUSTED_IMAGE_HOSTS = new Set([
  'upload.wikimedia.org',
  'commons.wikimedia.org',
  'res.cloudinary.com',
  'lh3.googleusercontent.com',
])

/**
 * True for a picture host that loads without asking. Any other host is fetched only after the
 * user clicks: an image URL picked by the model can carry chat content in its path, and loading
 * it would send that (plus the user's IP) to a stranger. Mirrors backend `isAllowedImageHost`.
 */
export function isTrustedImageHost(host: string): boolean {
  const h = host.toLowerCase().replace(/:\d+$/, '')
  return TRUSTED_IMAGE_HOSTS.has(h) || h === 'xride-labs.in' || h.endsWith('.xride-labs.in')
}

/** Tool id → readable label ("search_rides" → "Search rides"). */
export function humanizeToolName(tool: string): string {
  const words = tool.replace(/[_-]+/g, ' ').trim()
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : 'Tool'
}
