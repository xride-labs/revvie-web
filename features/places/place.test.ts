import { describe, expect, it } from 'vitest'

import { CITIES, nearestCity, searchCities } from './cities'
import { describeHit, roundCoord } from './place'

const feature = (
  properties: Record<string, unknown>,
  coordinates = [73.77683, 18.55912],
) => ({
  geometry: { coordinates: coordinates as [number, number] },
  properties,
})

describe('describeHit', () => {
  it('labels a picked point "Locality, City" and keeps it to two decimals', () => {
    const hit = describeHit(
      feature({ name: 'Baner', osm_value: 'suburb', city: 'Pune', state: 'Maharashtra' }),
    )
    expect(hit.place).toEqual({
      label: 'Baner, Pune',
      city: 'Pune',
      lat: 18.56,
      lng: 73.78,
    })
  })

  it('never puts a shop, house or street name into the public label', () => {
    const hit = describeHit(
      feature({
        name: 'Asha Rao Residence',
        osm_value: 'house',
        housenumber: '12',
        street: 'Lane 4',
        district: 'Aundh',
        city: 'Pune',
      }),
    )
    expect(hit.place.label).toBe('Aundh, Pune')
    // The result row may still show what was searched for.
    expect(hit.primary).toBe('Asha Rao Residence')
  })

  it('does not repeat the city for a city-level hit', () => {
    const hit = describeHit(
      feature(
        { name: 'Pune', osm_value: 'city', state: 'Maharashtra' },
        [73.8567, 18.5204],
      ),
    )
    expect(hit.place).toMatchObject({ label: 'Pune', city: 'Pune' })
  })

  it('names a whole state or district, never "Pinned area"', () => {
    const state = describeHit(feature({ name: 'Goa', osm_value: 'state', type: 'state' }))
    expect(state.place.label).toBe('Goa')
    const county = describeHit(
      feature({ name: 'Pune District', type: 'county', state: 'Maharashtra' }),
    )
    expect(county.place.label).toBe('Pune District')
  })

  it('rounds to about a kilometre', () => {
    expect(roundCoord(12.971599)).toBe(12.97)
    expect(roundCoord(-0.005)).toBe(-0)
  })
})

describe('cities', () => {
  it('finds a city by the start of its name, old names included', () => {
    expect(searchCities('pun')[0].name).toBe('Pune')
    expect(searchCities('bangalore')[0].name).toBe('Bengaluru')
    expect(searchCities('zzzz')).toEqual([])
    expect(searchCities('')).toEqual(CITIES)
  })

  it('lists the smaller capitals too', () => {
    for (const name of ['agartala', 'aizawl', 'gandhinagar', 'port blair'])
      expect(searchCities(name), name).toHaveLength(1)
  })

  it('names a point after a city only when it is close to one', () => {
    expect(nearestCity(18.53, 73.85)?.name).toBe('Pune')
    expect(nearestCity(23.0, 69.0)).toBeNull()
  })
})
