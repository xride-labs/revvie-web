import { describe, expect, it } from 'vitest'

import { buildCreateRidePayload, validateRideDraft, type RideDraft } from './ride-draft'

const base: RideDraft = {
  title: 'Sunrise loop',
  description: '',
  start: { name: 'Hebbal flyover, Bengaluru', lat: 13.04, lng: 77.59 },
  end: null,
  stops: [],
  date: '2027-01-04',
  time: '06:30',
  distance: '',
  duration: '',
  experienceLevel: '',
  pace: '',
  privacy: 'default',
}
const now = new Date('2026-12-25T10:00:00')

describe('validateRideDraft', () => {
  it('accepts a minimal ride', () => {
    expect(validateRideDraft(base, now)).toEqual({})
  })
  it('needs a name, a picked meeting point, date and time', () => {
    const e = validateRideDraft({ ...base, title: ' ', start: null, date: '', time: '' }, now)
    expect(Object.keys(e).sort()).toEqual(['date', 'start', 'time', 'title'])
  })
  it('rejects a time in the past', () => {
    expect(validateRideDraft({ ...base, date: '2026-12-24' }, now).date).toBeTruthy()
  })
  it('validates distance and whole-minute duration', () => {
    const e = validateRideDraft({ ...base, distance: '0', duration: '12.5' }, now)
    expect(e.distance).toBeTruthy()
    expect(e.duration).toBeTruthy()
  })
})

describe('buildCreateRidePayload', () => {
  it('sends only what the backend stores', () => {
    const p = buildCreateRidePayload(base)
    expect(p).toEqual({
      title: 'Sunrise loop',
      startLocation: 'Hebbal flyover, Bengaluru',
      startLat: 13.04,
      startLng: 77.59,
      scheduledAt: new Date('2027-01-04T06:30').toISOString(),
      keepPermanently: false,
    })
  })
  it('includes destination, stops, numbers, level, pace and privacy when set', () => {
    const p = buildCreateRidePayload({
      ...base,
      end: { name: 'Nandi Hills', lat: 13.37, lng: 77.68 },
      stops: [{ name: 'Fuel', lat: 13.2, lng: 77.6 }],
      distance: '62.5',
      duration: '95',
      experienceLevel: 'Intermediate',
      pace: 'Moderate',
      privacy: 'FRIENDS_ONLY',
    })
    expect(p).toMatchObject({
      endLocation: 'Nandi Hills',
      endLat: 13.37,
      endLng: 77.68,
      waypoints: [{ latitude: 13.2, longitude: 77.6, name: 'Fuel' }],
      distance: 62.5,
      duration: 95,
      experienceLevel: 'Intermediate',
      pace: 'Moderate',
      privacyLevel: 'FRIENDS_ONLY',
    })
  })
})
