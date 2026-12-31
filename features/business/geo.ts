import { z } from 'zod'

import { geoApi } from '@/core/store/api/services'

/**
 * Business address search through the backend geo proxy (`GET /geo/search`,
 * `GET /geo/reverse`, backend `src/geo/routes.ts`). Replaces the brand settings page's
 * direct browser calls to Nominatim (03 §2.2, G-R15): the backend caches, rate-limits and
 * keeps rider/brand queries away from third parties.
 *
 * Both routes answer with Photon GeoJSON (not the `{ success, data }` envelope);
 * `axiosBaseQuery` passes such bodies through unchanged.
 *
 * Endpoint names are prefixed (`businessGeo*`) so the geo track can add its own generic
 * endpoints on the same `geoApi` without colliding.
 */

const photonFeatureSchema = z.object({
  type: z.literal('Feature').optional(),
  geometry: z.object({
    type: z.string().optional(),
    coordinates: z.tuple([z.number(), z.number()]),
  }),
  properties: z
    .object({
      osm_id: z.union([z.number(), z.string()]).optional(),
      osm_type: z.string().optional(),
      osm_key: z.string().optional(),
      osm_value: z.string().optional(),
      type: z.string().optional(),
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
  type: z.string().optional(),
  features: z.array(photonFeatureSchema).default([]),
  superseded: z.boolean().optional(),
})

export type PhotonCollection = z.infer<typeof photonCollectionSchema>
export type PhotonFeature = z.infer<typeof photonFeatureSchema>

/** A geocoder hit mapped onto the BusinessProfile address columns. */
export interface BusinessPlace {
  id: string
  /** One-line label for the result list. */
  label: string
  /** Secondary line (city, state, country). */
  detail: string
  addressLine1: string | null
  city: string | null
  region: string | null
  country: string | null
  latitude: number
  longitude: number
}

function join(parts: (string | undefined | null)[], sep = ', '): string {
  return parts.filter((p): p is string => !!p && p.trim().length > 0).join(sep)
}

const SETTLEMENT_TYPES = new Set(['city', 'town', 'village', 'hamlet'])
const AREA_TYPES = new Set([
  ...SETTLEMENT_TYPES,
  'locality',
  'suburb',
  'district',
  'county',
  'state',
  'country',
])

/** Map a Photon feature onto business address fields. Pure; unit-tested. */
export function toBusinessPlace(feature: PhotonFeature, index = 0): BusinessPlace {
  const p = feature.properties ?? {}
  const [longitude, latitude] = feature.geometry.coordinates
  const street = join([p.housenumber, p.street], ' ')
  const kind = p.type ?? p.osm_value ?? ''
  // Settlement/area hits name a place, not an address line.
  const areaLevel = AREA_TYPES.has(kind)
  // Never `district` or `locality`: in India those are a ward or a neighbourhood, not a city
  // (the same rule as features/places/place.ts).
  const city =
    p.city ?? (SETTLEMENT_TYPES.has(kind) ? p.name : undefined) ?? p.county ?? null
  const addressLine1 = street || (!areaLevel && p.name && p.name !== city ? p.name : '') || null
  const label = p.name || street || city || join([p.state, p.country]) || 'Unnamed place'
  const detail = join(
    [label === street ? null : street, city, p.state, p.country].filter((x) => x !== label),
  )
  return {
    id: `${p.osm_type ?? 'x'}${p.osm_id ?? `${latitude},${longitude}`}-${index}`,
    label,
    detail,
    addressLine1,
    city,
    region: p.state ?? null,
    country: p.country ?? null,
    latitude,
    longitude,
  }
}

export const businessGeoApi = geoApi.injectEndpoints({
  endpoints: (build) => ({
    businessGeoSearch: build.query<BusinessPlace[], { q: string; final?: boolean }>({
      query: ({ q, final = true }) => ({
        url: '/geo/search',
        params: { q, limit: 6, final: final ? 'true' : 'false' },
      }),
      transformResponse: (raw: unknown) => {
        const parsed = photonCollectionSchema.safeParse(raw)
        if (!parsed.success) return []
        return parsed.data.features.map(toBusinessPlace)
      },
      providesTags: ['GeoSearch'],
    }),
    businessGeoReverse: build.query<BusinessPlace | null, { lat: number; lng: number }>({
      query: ({ lat, lng }) => ({ url: '/geo/reverse', params: { lat, lng } }),
      transformResponse: (raw: unknown) => {
        const parsed = photonCollectionSchema.safeParse(raw)
        const first = parsed.success ? parsed.data.features[0] : undefined
        return first ? toBusinessPlace(first) : null
      },
      providesTags: ['GeoPlace'],
    }),
  }),
})

export const { useLazyBusinessGeoSearchQuery, useLazyBusinessGeoReverseQuery } =
  businessGeoApi
