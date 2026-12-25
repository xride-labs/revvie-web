import { describe, expect, it } from 'vitest'

import { buildIcsEvent, escapeIcsText, foldIcsLine, formatIcsDate, slugifyFileName } from './ics'

describe('formatIcsDate', () => {
  it('formats UTC basic form', () => {
    expect(formatIcsDate(new Date('2027-01-04T06:30:00.000Z'))).toBe('20270104T063000Z')
  })
})

describe('escapeIcsText', () => {
  it('escapes backslash, semicolon, comma and newlines', () => {
    expect(escapeIcsText('a\\b;c,d\ne')).toBe('a\\\\b\\;c\\,d\\ne')
  })
})

describe('foldIcsLine', () => {
  it('leaves short lines alone', () => {
    expect(foldIcsLine('SUMMARY:Hi')).toBe('SUMMARY:Hi')
  })
  it('folds long lines at 75 octets with a leading space', () => {
    const folded = foldIcsLine(`DESCRIPTION:${'x'.repeat(200)}`)
    const parts = folded.split('\r\n')
    expect(parts.length).toBeGreaterThan(1)
    expect(new TextEncoder().encode(parts[0]).length).toBeLessThanOrEqual(75)
    for (const p of parts.slice(1)) {
      expect(p.startsWith(' ')).toBe(true)
      expect(new TextEncoder().encode(p).length).toBeLessThanOrEqual(75)
    }
    expect(folded.replace(/\r\n /g, '')).toBe(`DESCRIPTION:${'x'.repeat(200)}`)
  })
  it('never splits a multi-byte character', () => {
    const folded = foldIcsLine(`SUMMARY:${'₹'.repeat(40)}`)
    expect(folded.replace(/\r\n /g, '')).toBe(`SUMMARY:${'₹'.repeat(40)}`)
  })
})

describe('buildIcsEvent', () => {
  const base = {
    uid: 'ride-1@revvie.xride-labs.in',
    title: 'Sunrise loop, Nandi',
    start: new Date('2027-01-04T01:00:00.000Z'),
    now: new Date('2026-12-25T00:00:00.000Z'),
  }

  it('builds a VEVENT with CRLF line endings', () => {
    const ics = buildIcsEvent({ ...base, location: 'Hebbal; flyover', url: 'https://x.test/r/1' })
    expect(ics).toContain('BEGIN:VCALENDAR\r\n')
    expect(ics).toContain('UID:ride-1@revvie.xride-labs.in\r\n')
    expect(ics).toContain('DTSTART:20270104T010000Z\r\n')
    expect(ics).toContain('SUMMARY:Sunrise loop\\, Nandi\r\n')
    expect(ics).toContain('LOCATION:Hebbal\\; flyover\r\n')
    expect(ics).toContain('URL:https://x.test/r/1\r\n')
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true)
  })

  it('does not invent an end time when none is known', () => {
    expect(buildIcsEvent(base)).not.toContain('DTEND')
  })

  it('adds DTEND only when it is after the start', () => {
    const end = new Date('2027-01-04T03:00:00.000Z')
    expect(buildIcsEvent({ ...base, end })).toContain('DTEND:20270104T030000Z')
    expect(buildIcsEvent({ ...base, end: base.start })).not.toContain('DTEND')
  })
})

describe('slugifyFileName', () => {
  it('makes a safe stem', () => {
    expect(slugifyFileName('Sunrise loop, Nandi Hills!')).toBe('sunrise-loop-nandi-hills')
  })
  it('falls back when nothing is left', () => {
    expect(slugifyFileName('!!!', 'revvie-ride')).toBe('revvie-ride')
  })
})
