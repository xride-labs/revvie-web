import { describe, expect, it } from 'vitest'

import {
  buildCreateEventPayload,
  buildUpdateEventPayload,
  draftFromEvent,
  emptyEventDraft,
  emptyTier,
  hasErrors,
  validateEventDraft,
  type EventDraft,
} from './event-draft'
import type { EventItem } from './schemas'

const now = new Date('2026-12-25T10:00:00')

function draft(patch: Partial<EventDraft> = {}): EventDraft {
  return { ...emptyEventDraft(), title: 'Breakfast run', startsAt: '2027-01-10T07:00', ...patch }
}

describe('validateEventDraft', () => {
  it('accepts a minimal free event', () => {
    expect(hasErrors(validateEventDraft(draft(), { now, mode: 'create' }))).toBe(false)
  })

  it('needs a 3+ character title and a future start on create', () => {
    const e = validateEventDraft(draft({ title: 'ab', startsAt: '2026-12-01T07:00' }), {
      now,
      mode: 'create',
    })
    expect(e.title).toBeTruthy()
    expect(e.startsAt).toBeTruthy()
  })

  it('allows a past start when editing (the event may have started)', () => {
    const e = validateEventDraft(draft({ startsAt: '2026-12-01T07:00' }), { now, mode: 'edit' })
    expect(e.startsAt).toBeUndefined()
  })

  it('requires the end after the start', () => {
    const e = validateEventDraft(draft({ endsAt: '2027-01-10T06:00' }), { now, mode: 'create' })
    expect(e.endsAt).toBe('End after the start.')
  })

  it('validates links and capacity', () => {
    const e = validateEventDraft(draft({ bannerImage: 'not a url', ticketUrl: 'ftp://x', capacity: '0' }), {
      now,
      mode: 'create',
    })
    expect(e.bannerImage).toBeTruthy()
    expect(e.ticketUrl).toBeTruthy()
    expect(e.capacity).toBeTruthy()
  })

  it('validates each ticket type against the backend limits', () => {
    const e = validateEventDraft(
      draft({
        ticketing: 'tiers',
        tiers: [
          { name: 'G', description: '', price: 'abc', quantity: '0', maxPerUser: '11' },
          { name: 'VIP', description: '', price: '499.50', quantity: '20', maxPerUser: '2' },
        ],
      }),
      { now, mode: 'create' },
    )
    expect(e.tierFields?.[0]).toMatchObject({
      name: expect.any(String),
      price: expect.any(String),
      quantity: expect.any(String),
      maxPerUser: expect.any(String),
    })
    expect(e.tierFields?.[1]).toBeUndefined()
  })
})

describe('buildCreateEventPayload', () => {
  it('sends a free event with price 0 and no tiers', () => {
    const p = buildCreateEventPayload(draft({ capacity: '40' }))
    expect(p).toMatchObject({ title: 'Breakfast run', price: 0, maxAttendees: 40, visibility: 'PUBLIC' })
    expect(p.tiers).toBeUndefined()
    expect(p.scheduledAt).toBe(new Date('2027-01-10T07:00').toISOString())
  })

  it('maps tiers and uses the cheapest as the headline price', () => {
    const p = buildCreateEventPayload(
      draft({
        ticketing: 'tiers',
        tiers: [
          { ...emptyTier(), name: 'Paddock', price: '999', quantity: '20', maxPerUser: '2' },
          { ...emptyTier(), name: 'General', price: '299.5', quantity: '100' },
        ],
      }),
    )
    expect(p.tiers).toEqual([
      { name: 'Paddock', price: 999, quantity: 20, maxPerUser: 2 },
      { name: 'General', price: 299.5, quantity: 100, maxPerUser: 5 },
    ])
    expect(p.price).toBe(299.5)
  })

  it('maps "not listed" to CLUB_ONLY for club events and PRIVATE otherwise', () => {
    expect(buildCreateEventPayload(draft({ listing: 'unlisted' })).visibility).toBe('PRIVATE')
    expect(buildCreateEventPayload(draft({ listing: 'unlisted', clubId: 'c1' })).visibility).toBe(
      'CLUB_ONLY',
    )
  })

  it('sends venue coordinates when a place was picked', () => {
    const p = buildCreateEventPayload(draft({ venue: { name: 'Hebbal', lat: 13, lng: 77.6 } }))
    expect(p).toMatchObject({ location: 'Hebbal', latitude: 13, longitude: 77.6 })
  })
})

describe('draftFromEvent / buildUpdateEventPayload', () => {
  const event = {
    id: 'e1',
    title: 'Track day',
    description: null,
    location: 'Old venue',
    latitude: null,
    longitude: null,
    scheduledAt: '2027-02-01T03:30:00.000Z',
    status: 'PLANNED',
    isFeatured: false,
    visibility: 'CLUB_ONLY',
    category: 'TRACK_DAY',
    maxAttendees: 80,
    creatorId: 'u1',
    clubId: 'c1',
    participantCount: 3,
  } as EventItem

  it('keeps an old free-text venue without inventing coordinates', () => {
    const d = draftFromEvent(event)
    expect(d.venue).toBeNull()
    expect(d.venueText).toBe('Old venue')
    expect(d.listing).toBe('unlisted')
    const p = buildUpdateEventPayload(d, event)
    expect(p.location).toBe('Old venue')
    expect(p).not.toHaveProperty('latitude')
    expect(p.visibility).toBe('CLUB_ONLY')
    expect(p.maxAttendees).toBe(80)
    expect(p).not.toHaveProperty('tiers')
  })

  it('takes off the end, limit and venue the host emptied, and leaves alone what was never set', () => {
    const had = { ...event, endedAt: '2027-02-01T08:30:00.000Z' }
    const emptied = { ...draftFromEvent(had), endsAt: '', capacity: '', venueText: '' }
    expect(buildUpdateEventPayload(emptied, had)).toMatchObject({
      endedAt: null,
      maxAttendees: null,
      location: null,
      latitude: null,
      longitude: null,
    })

    const bare = { ...event, endedAt: null, maxAttendees: null, location: null }
    const p = buildUpdateEventPayload(draftFromEvent(bare), bare)
    for (const key of ['endedAt', 'maxAttendees', 'location', 'latitude']) {
      expect(p).not.toHaveProperty(key)
    }
  })
})
