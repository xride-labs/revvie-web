import { z } from 'zod'

/**
 * A place a user picked: what a listing or a club stores. `label` is always "Locality, City"
 * derived from the point, never a shop, house or street name, because buyers and riders see it.
 * Coordinates are kept to two decimals (about a kilometre), so they never point at a door.
 */
export interface PickedPlace {
  label: string
  city: string | null
  lat: number
  lng: number
}

export const roundCoord = (value: number): number => Math.round(value * 100) / 100

/** `GET /geo/search` and `/geo/reverse` answer in Photon GeoJSON (backend `src/geo`). */
export const placeFeatureSchema = z.object({
  geometry: z.object({ coordinates: z.tuple([z.number(), z.number()]) }),
  properties: z
    .object({
      name: z.string().optional(),
      type: z.string().optional(),
      osm_value: z.string().optional(),
      street: z.string().optional(),
      district: z.string().optional(),
      locality: z.string().optional(),
      city: z.string().optional(),
      county: z.string().optional(),
      state: z.string().optional(),
    })
    .default({}),
})

export const placeCollectionSchema = z.object({
  features: z.array(placeFeatureSchema).default([]),
  /** A newer search from the same user replaced this one. */
  superseded: z.boolean().optional(),
})

export type PlaceFeature = z.input<typeof placeFeatureSchema>

export interface PlaceHit {
  /** What the person searched for, for the result row. */
  primary: string
  /** The label that will be saved, plus the state, so near-identical rows differ. */
  secondary: string
  place: PickedPlace
}

const SETTLEMENTS = ['city', 'town', 'village', 'hamlet']
/** Too big to have a locality or a city: the hit's own name is the label. */
const REGIONS = ['county', 'state', 'country']
const AREAS = [
  ...SETTLEMENTS,
  'suburb',
  'neighbourhood',
  'quarter',
  'locality',
  'district',
]

export function describeHit(feature: PlaceFeature): PlaceHit {
  const p = feature.properties ?? {}
  const [lng, lat] = feature.geometry.coordinates
  // A geocoder says what kind of thing it found in either field.
  const kinds = [p.type, p.osm_value].filter(Boolean) as string[]
  const isArea = kinds.some((kind) => AREAS.includes(kind))
  const isSettlement = kinds.some((kind) => SETTLEMENTS.includes(kind))
  const isRegion = kinds.some((kind) => REGIONS.includes(kind))
  const city = p.city ?? (isSettlement ? p.name : undefined) ?? p.county ?? null
  const ownName = isArea && p.name !== city ? p.name : undefined
  const locality = ownName ?? p.locality ?? p.district
  const label =
    Array.from(new Set([locality, city].filter(Boolean))).join(', ') ||
    (isRegion ? p.name : undefined) ||
    p.state ||
    'Pinned area'

  const primary = p.name || p.street || label
  const secondary = Array.from(new Set([label, p.state].filter(Boolean)))
    .filter((part) => part !== primary)
    .join(', ')
  return {
    primary,
    secondary,
    place: { label, city, lat: roundCoord(lat), lng: roundCoord(lng) },
  }
}
