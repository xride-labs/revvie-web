import { z } from 'zod'

/**
 * Backend geo proxy (`/api/geo`, backend `src/geo/routes.ts`). Success bodies are the
 * engines' own wire formats, NOT the `{ success, data }` envelope: search/reverse return a
 * Photon GeoJSON FeatureCollection, route returns OSRM-style JSON.
 */
export const photonFeatureSchema = z.object({
  type: z.literal('Feature').optional(),
  geometry: z.object({
    type: z.literal('Point').optional(),
    coordinates: z.tuple([z.number(), z.number()]),
  }),
  properties: z
    .object({
      osm_id: z.union([z.number(), z.string()]).optional(),
      osm_type: z.string().optional(),
      name: z.string().optional(),
      housenumber: z.string().optional(),
      street: z.string().optional(),
      district: z.string().optional(),
      locality: z.string().optional(),
      city: z.string().optional(),
      county: z.string().optional(),
      state: z.string().optional(),
      postcode: z.string().optional(),
      country: z.string().optional(),
    })
    .passthrough()
    .default({}),
})

export const photonCollectionSchema = z.object({
  type: z.literal('FeatureCollection').optional(),
  features: z.array(photonFeatureSchema).default([]),
  /** A newer search from the same user replaced this one; ignore the (empty) result. */
  superseded: z.boolean().optional(),
})

export type PhotonFeature = z.infer<typeof photonFeatureSchema>
export type PhotonCollection = z.infer<typeof photonCollectionSchema>

export const geoRouteResponseSchema = z.object({
  code: z.string(),
  routes: z
    .array(
      z.object({
        /** metres */
        distance: z.number(),
        /** seconds */
        duration: z.number(),
      }).passthrough(),
    )
    .default([]),
  provider: z.string().optional(),
})
export type GeoRouteResponse = z.infer<typeof geoRouteResponseSchema>

/** A place the user picked: label + coordinates (what POST /rides and events store). */
export interface PlaceValue {
  name: string
  lat: number
  lng: number
}

export interface PlaceSearchParams {
  q: string
  /** Bias results towards this point (e.g. the start of the route). */
  lat?: number
  lng?: number
  limit?: number
}

/** Turns a Photon feature into a short primary line, a secondary line and a PlaceValue. */
export function describePlace(feature: PhotonFeature): {
  primary: string
  secondary: string
  value: PlaceValue
} {
  const p = feature.properties
  const [lng, lat] = feature.geometry.coordinates
  const street = [p.street, p.housenumber].filter(Boolean).join(' ')
  const primary = p.name || street || p.locality || p.district || p.city || p.state || 'Unnamed place'
  const area = [p.locality ?? p.district, p.city, p.state, p.country]
    .filter((part): part is string => !!part && part !== primary)
  const secondary = Array.from(new Set(area)).join(', ')
  const name = [primary, ...area.slice(0, 2)].join(', ')
  return { primary, secondary, value: { name, lat, lng } }
}
