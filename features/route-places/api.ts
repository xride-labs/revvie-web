import { geoApi } from '@/core/store/api/services'

import type { GeoRouteResponse, PhotonCollection, PlaceSearchParams, PlaceValue } from './schemas'

/**
 * Place search and route estimates through the Revvie backend (`/api/geo/*`), which caches,
 * rate-limits and keeps rider queries away from third-party geocoders. Replaces the
 * browser-side Nominatim calls the ride and event forms used to make.
 *
 * Endpoint names are prefixed (`routePlaces…`) so they cannot collide with other modules that
 * inject into the shared `geoApi`.
 */
export const routePlacesApi = geoApi.injectEndpoints({
  endpoints: (build) => ({
    routePlacesSearch: build.query<PhotonCollection, PlaceSearchParams>({
      query: ({ q, lat, lng, limit = 6 }) => ({
        url: '/geo/search',
        params: {
          q,
          limit,
          ...(typeof lat === 'number' && typeof lng === 'number' ? { lat, lng } : {}),
        },
      }),
      providesTags: (_r, _e, { q }) => [{ type: 'GeoSearch', id: q.toLowerCase() }],
      keepUnusedDataFor: 300,
    }),

    /** Road distance / time for start → stops → destination (motorcycle profile). */
    routePlacesEstimate: build.mutation<GeoRouteResponse, { points: PlaceValue[] }>({
      query: ({ points }) => ({
        url: '/geo/route',
        method: 'POST',
        body: {
          coordinates: points.map((p) => ({ lat: p.lat, lng: p.lng })),
          profile: 'motorcycle',
          preference: 'fastest',
        },
      }),
    }),
  }),
})

export const { useRoutePlacesSearchQuery, useRoutePlacesEstimateMutation } = routePlacesApi
