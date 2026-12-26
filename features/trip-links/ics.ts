/**
 * Minimal RFC 5545 calendar file for one event, built on the client so "Add to calendar"
 * downloads a real `.ics` that Google Calendar, Apple Calendar and Outlook import.
 *
 * No end time is invented: when the duration is unknown the VEVENT carries only DTSTART.
 */
export interface IcsEventInput {
  /** Stable id, e.g. `ride-<id>@revvie.xride-labs.in`, so re-importing updates instead of duplicating. */
  uid: string
  title: string
  start: Date
  end?: Date | null
  location?: string | null
  description?: string | null
  url?: string | null
  /** Defaults to now; injectable for tests. */
  now?: Date
}

/** `20261225T063000Z` */
export function formatIcsDate(date: Date): string {
  return date
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '')
}

/** Escapes TEXT values (RFC 5545 §3.3.11). */
export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
}

/** Folds a content line at 75 octets (RFC 5545 §3.1), continuation lines start with a space. */
export function foldIcsLine(line: string): string {
  const encoder = new TextEncoder()
  if (encoder.encode(line).length <= 75) return line
  const parts: string[] = []
  let current = ''
  let currentBytes = 0
  for (const char of line) {
    const bytes = encoder.encode(char).length
    const limit = parts.length === 0 ? 75 : 74
    if (currentBytes + bytes > limit) {
      parts.push(current)
      current = ''
      currentBytes = 0
    }
    current += char
    currentBytes += bytes
  }
  if (current) parts.push(current)
  return parts.join('\r\n ')
}

export function buildIcsEvent(input: IcsEventInput): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Revvie//Revvie web//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${input.uid}`,
    `DTSTAMP:${formatIcsDate(input.now ?? new Date())}`,
    `DTSTART:${formatIcsDate(input.start)}`,
  ]
  if (input.end && input.end.getTime() > input.start.getTime()) {
    lines.push(`DTEND:${formatIcsDate(input.end)}`)
  }
  lines.push(`SUMMARY:${escapeIcsText(input.title)}`)
  if (input.location) lines.push(`LOCATION:${escapeIcsText(input.location)}`)
  const description = [input.description?.trim(), input.url].filter(Boolean).join('\n\n')
  if (description) lines.push(`DESCRIPTION:${escapeIcsText(description)}`)
  if (input.url) lines.push(`URL:${input.url}`)
  lines.push('END:VEVENT', 'END:VCALENDAR')
  return lines.map(foldIcsLine).join('\r\n') + '\r\n'
}

/** Safe file name stem from a title: "Sunrise loop, Nandi" -> "sunrise-loop-nandi". */
export function slugifyFileName(title: string, fallback = 'revvie'): string {
  const slug = title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_-]+/g, '-')
    .slice(0, 60)
    .replace(/-+$/, '')
  return slug || fallback
}
