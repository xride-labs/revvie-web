import { describe, expect, it } from 'vitest'

import { photonCollectionSchema, toBusinessPlace } from './geo'

// Shape of backend /api/geo/search (Photon GeoJSON, normalisePhoton), trimmed.
const collection = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [73.8567, 18.5204] },
      properties: {
        osm_id: 42,
        osm_type: 'N',
        name: 'Moto Care Service Centre',
        housenumber: '12',
        street: 'FC Road',
        city: 'Pune',
        state: 'Maharashtra',
        country: 'India',
      },
    },
    {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [77.209, 28.6139] },
      properties: {
        name: 'New Delhi',
        type: 'city',
        state: 'Delhi',
        country: 'India',
        osm_type: 'R',
        osm_id: 7,
      },
    },
  ],
}

describe('photon collection', () => {
  it('parses the backend geo payload', () => {
    const parsed = photonCollectionSchema.safeParse(collection)
    expect(parsed.success).toBe(true)
  })

  it('maps a shop onto the business address columns', () => {
    const parsed = photonCollectionSchema.parse(collection)
    const place = toBusinessPlace(parsed.features[0], 0)
    expect(place).toMatchObject({
      label: 'Moto Care Service Centre',
      addressLine1: '12 FC Road',
      city: 'Pune',
      region: 'Maharashtra',
      country: 'India',
      latitude: 18.5204,
      longitude: 73.8567,
    })
    expect(place.detail).toBe('12 FC Road, Pune, Maharashtra, India')
  })

  it('leaves a ward out of the city field', () => {
    const place = toBusinessPlace({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [77.62, 12.93] },
      properties: {
        name: 'Koramangala',
        type: 'locality',
        district: 'Sri Lakshmi Devi Ward',
        county: 'Bangalore South',
        state: 'Karnataka',
      },
    })
    expect(place.city).toBe('Bangalore South')
  })

  it('does not invent a street for a city-level hit', () => {
    const parsed = photonCollectionSchema.parse(collection)
    const place = toBusinessPlace(parsed.features[1], 1)
    expect(place.addressLine1).toBeNull()
    expect(place.city).toBe('New Delhi')
    expect(place.region).toBe('Delhi')
  })
})
