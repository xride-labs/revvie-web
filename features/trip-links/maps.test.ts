import { describe, expect, it } from 'vitest'

import { googleMapsDirectionsUrl, googleMapsPlaceUrl, parseRideWaypoints } from './maps'

describe('googleMapsPlaceUrl', () => {
  it('uses coordinates when present', () => {
    expect(googleMapsPlaceUrl({ lat: 12.97, lng: 77.59, label: 'MG Road' })).toBe(
      'https://www.google.com/maps/search/?api=1&query=12.97%2C77.59',
    )
  })
  it('falls back to the label', () => {
    expect(googleMapsPlaceUrl({ lat: null, lng: null, label: 'Nandi Hills' })).toBe(
      'https://www.google.com/maps/search/?api=1&query=Nandi%20Hills',
    )
  })
  it('returns null with nothing to point at', () => {
    expect(googleMapsPlaceUrl({ lat: null, lng: null, label: '  ' })).toBeNull()
    expect(googleMapsPlaceUrl(null)).toBeNull()
  })
})

describe('googleMapsDirectionsUrl', () => {
  it('builds origin, destination and waypoints', () => {
    const url = new URL(
      googleMapsDirectionsUrl(
        { lat: 1, lng: 2 },
        { lat: 3, lng: 4 },
        [{ lat: 5, lng: 6 }, { lat: null, lng: null, label: 'Cafe' }],
      )!,
    )
    expect(url.origin + url.pathname).toBe('https://www.google.com/maps/dir/')
    expect(url.searchParams.get('api')).toBe('1')
    expect(url.searchParams.get('origin')).toBe('1,2')
    expect(url.searchParams.get('destination')).toBe('3,4')
    expect(url.searchParams.get('waypoints')).toBe('5,6|Cafe')
  })
  it('falls back to a pin without a destination', () => {
    expect(googleMapsDirectionsUrl({ lat: 1, lng: 2 }, null)).toBe(
      'https://www.google.com/maps/search/?api=1&query=1%2C2',
    )
  })
  it('caps waypoints at 9', () => {
    const stops = Array.from({ length: 12 }, (_, i) => ({ lat: i, lng: i }))
    const url = new URL(googleMapsDirectionsUrl({ lat: 0, lng: 0 }, { lat: 9, lng: 9 }, stops)!)
    expect(url.searchParams.get('waypoints')!.split('|')).toHaveLength(9)
  })
})

describe('parseRideWaypoints', () => {
  it('reads the POST /rides waypoint shape and ignores junk', () => {
    expect(
      parseRideWaypoints([
        { latitude: 1, longitude: 2, name: 'Fuel' },
        { lat: 3, lng: 4 },
        'nope',
        { name: 'No coords' },
        {},
      ]),
    ).toEqual([
      { lat: 1, lng: 2, label: 'Fuel' },
      { lat: 3, lng: 4, label: null },
      { lat: null, lng: null, label: 'No coords' },
    ])
  })
  it('returns [] for non-arrays', () => {
    expect(parseRideWaypoints(null)).toEqual([])
    expect(parseRideWaypoints('[]')).toEqual([])
  })
})
