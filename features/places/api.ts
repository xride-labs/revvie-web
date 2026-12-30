import { geoApi } from '@/core/store/api/services'

import { describeHit, placeCollectionSchema, type PlaceHit } from './place'

/**
 * Place search and reverse lookup through our own geo proxy (`/api/geo`, session required).
 * Never call a public geocoder from the browser: its usage policy forbids it and it would
 * see what people type.
 */
export const placesApi = geoApi.injectEndpoints({
  endpoints: (build) => ({
    placesSearch: build.query<
      { hits: PlaceHit[]; superseded: boolean },
      { q: string; final: boolean }
    >({
      // `final` marks a deliberate search (Enter) rather than as-you-type completion.
      query: ({ q, final }) => ({
        url: '/geo/search',
        params: { q, limit: 6, final: final ? 'true' : 'false' },
      }),
      transformResponse: (raw: unknown) => {
        const parsed = placeCollectionSchema.parse(raw)
        return {
          hits: parsed.features.map(describeHit),
          superseded: !!parsed.superseded,
        }
      },
      providesTags: ['GeoSearch'],
    }),
    placesReverse: build.query<PlaceHit | null, { lat: number; lng: number }>({
      query: ({ lat, lng }) => ({ url: '/geo/reverse', params: { lat, lng } }),
      transformResponse: (raw: unknown) => {
        const first = placeCollectionSchema.parse(raw).features[0]
        return first ? describeHit(first) : null
      },
      providesTags: ['GeoPlace'],
    }),
  }),
})

export const { useLazyPlacesSearchQuery, useLazyPlacesReverseQuery } = placesApi
