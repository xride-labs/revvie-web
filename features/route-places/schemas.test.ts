import { describe, expect, it } from 'vitest'

import { describePlace, photonCollectionSchema } from './schemas'

describe('photonCollectionSchema', () => {
  it('parses a Photon FeatureCollection and the superseded marker', () => {
    const parsed = photonCollectionSchema.parse({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [77.59, 12.97] },
          properties: { name: 'Cubbon Park', city: 'Bengaluru', country: 'India', osm_id: 1 },
        },
      ],
    })
    expect(parsed.features).toHaveLength(1)
    expect(photonCollectionSchema.parse({ features: [], superseded: true }).superseded).toBe(true)
  })
})

describe('describePlace', () => {
  it('uses name, then area for the secondary line, and [lng, lat] order', () => {
    const d = describePlace({
      geometry: { coordinates: [77.59, 12.97] },
      properties: { name: 'Cubbon Park', city: 'Bengaluru', state: 'Karnataka', country: 'India' },
    })
    expect(d.primary).toBe('Cubbon Park')
    expect(d.secondary).toBe('Bengaluru, Karnataka, India')
    expect(d.value).toEqual({ name: 'Cubbon Park, Bengaluru, Karnataka', lat: 12.97, lng: 77.59 })
  })
  it('falls back to the street address when there is no name', () => {
    const d = describePlace({
      geometry: { coordinates: [1, 2] },
      properties: { street: 'MG Road', housenumber: '12', city: 'Bengaluru' },
    })
    expect(d.primary).toBe('MG Road 12')
  })
})
