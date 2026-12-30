import { describe, expect, it } from 'vitest'

import { searchCities } from '@/features/places/cities'
import { roundCoord } from '@/features/places/place'

import {
  AREA_COOKIE,
  areaCookie,
  normaliseArea,
  readAreaCookie,
  widerRadius,
  type BrowseArea,
} from './area'
import {
  activeFilterCount,
  browseHref,
  parseBrowseParams,
  toApiQuery,
} from './browse-params'
import { formatDistance, formatPrice, metaLine, truncate } from './format'
import { sellHrefFor } from './sell-href'

describe('parseBrowseParams', () => {
  it('defaults to newest, page 1, no filters', () => {
    expect(parseBrowseParams({})).toEqual({ sort: 'newest', page: 1 })
  })

  it('keeps only values the API accepts', () => {
    const params = parseBrowseParams({
      category: 'Parts',
      condition: 'Like New',
      sort: 'price_desc',
      minPrice: '1000',
      maxPrice: '25000',
      search: '  levers ',
      page: '3',
    })
    expect(params).toEqual({
      category: 'Parts',
      condition: 'Like New',
      sort: 'price_desc',
      minPrice: 1000,
      maxPrice: 25000,
      search: 'levers',
      page: 3,
    })
  })

  it('drops unknown or malformed values instead of sending them upstream', () => {
    const params = parseBrowseParams({
      category: 'Spaceships',
      condition: 'Mint',
      sort: 'rating',
      minPrice: '-5',
      maxPrice: 'abc',
      page: '0',
    })
    expect(params).toEqual({ sort: 'newest', page: 1 })
  })

  it('maps the pre-redesign "Bikes" link onto the real category', () => {
    expect(parseBrowseParams({ category: 'Bikes' }).category).toBe('Motorcycle')
  })

  it('swaps a reversed price range rather than returning nothing', () => {
    const params = parseBrowseParams({ minPrice: '9000', maxPrice: '100' })
    expect(params.minPrice).toBe(100)
    expect(params.maxPrice).toBe(9000)
  })

  it('takes the first value of a repeated param', () => {
    expect(parseBrowseParams({ category: ['Gear', 'Parts'] }).category).toBe('Gear')
  })
})

describe('browseHref', () => {
  const base = parseBrowseParams({ category: 'Parts', page: '4' })

  it('resets to page 1 when a filter changes', () => {
    expect(browseHref(base, { condition: 'New' })).toBe(
      '/marketplace?category=Parts&condition=New',
    )
  })

  it('keeps the filters when only the page changes', () => {
    expect(browseHref(base, { page: 5 })).toBe('/marketplace?category=Parts&page=5')
  })

  it('clears a filter when it is set to undefined', () => {
    expect(browseHref(base, { category: undefined })).toBe('/marketplace')
  })

  it('leaves the default sort out of the URL', () => {
    expect(browseHref(parseBrowseParams({}), { sort: 'newest' })).toBe('/marketplace')
    expect(browseHref(parseBrowseParams({}), { sort: 'price_asc' })).toBe(
      '/marketplace?sort=price_asc',
    )
  })
})

describe('toApiQuery and activeFilterCount', () => {
  it('sends the page size and every filter', () => {
    const query = toApiQuery(parseBrowseParams({ search: 'helmet', minPrice: '500' }))
    expect(query).toMatchObject({ page: 1, limit: 24, sort: 'newest', search: 'helmet', minPrice: 500 })
  })

  it('counts a price range as one filter and ignores search and sort', () => {
    const params = parseBrowseParams({
      minPrice: '1',
      maxPrice: '2',
      category: 'Gear',
      search: 'x',
      sort: 'price_asc',
    })
    expect(activeFilterCount(params)).toBe(2)
  })
})

describe('format helpers', () => {
  it('formats rupees without decimals', () => {
    expect(formatPrice(125000, 'INR')).toBe('₹1,25,000')
  })

  it('falls back gracefully on an unknown currency code', () => {
    expect(formatPrice(500, 'XX')).toBe('XX 500')
  })

  it('joins only the parts that exist', () => {
    expect(metaLine('New', null, undefined, 'Pune')).toBe('New · Pune')
  })

  it('truncates at a word boundary', () => {
    expect(truncate('one two three four five', 12)).toBe('one two…')
    expect(truncate('short', 12)).toBe('short')
  })
})

describe('sellHrefFor', () => {
  it('sends club managers to the console form and brand teams to the brand portal', () => {
    expect(sellHrefFor(['USER', 'CLUB_OWNER'])).toBe('/marketplace/create')
    expect(sellHrefFor(['BRAND_ADMIN'])).toBe('/brand/products/create')
  })

  it('gives plain riders and visitors no web sell button', () => {
    expect(sellHrefFor(['USER'])).toBeNull()
    expect(sellHrefFor(undefined)).toBeNull()
  })
})

describe('browse area', () => {
  const pune: BrowseArea = { lat: 18.52, lng: 73.86, radiusKm: 50, label: 'Pune' }

  it('is "All India" until a city is chosen', () => {
    const params = parseBrowseParams({})
    expect(params.area).toBeUndefined()
    expect(toApiQuery(params)).toMatchObject({
      lat: undefined,
      lng: undefined,
      radiusKm: undefined,
    })
  })

  it('searches within 50 km of the chosen city, so a listing saved there is found', () => {
    const city = searchCities('pune')[0]
    const area = normaliseArea({ lat: city.lat, lng: city.lng, label: city.name })!
    const query = toApiQuery(parseBrowseParams({}, area))
    expect(query).toMatchObject({ lat: city.lat, lng: city.lng, radiusKm: 50 })
    // A web listing is saved with coordinates rounded to two decimals, inside that circle.
    expect(Math.abs(city.lat - roundCoord(18.5204))).toBeLessThan(0.1)
  })

  it('takes the area from the URL ahead of the remembered one', () => {
    const params = parseBrowseParams(
      { lat: '19.08', lng: '72.88', radius: '10', place: 'Mumbai' },
      pune,
    )
    expect(params.area).toEqual({ lat: 19.08, lng: 72.88, radiusKm: 10, label: 'Mumbai' })
  })

  it('ignores a broken area in the URL and keeps the remembered one', () => {
    expect(parseBrowseParams({ lat: '200', lng: 'x' }, pune).area).toEqual(pune)
    expect(normaliseArea({ lat: 1, lng: 2, radiusKm: 9000 })?.radiusKm).toBe(500)
  })

  it('keeps the area through filter and page links', () => {
    const params = parseBrowseParams({}, pune)
    expect(browseHref(params, { condition: 'New' })).toBe(
      '/marketplace?condition=New&lat=18.52&lng=73.86&radius=50&place=Pune',
    )
    expect(browseHref(params, { area: undefined })).toBe('/marketplace')
  })

  it('offers nearest first only with a point', () => {
    expect(parseBrowseParams({ sort: 'distance' }).sort).toBe('newest')
    expect(toApiQuery(parseBrowseParams({ sort: 'distance' }, pune)).sort).toBe('distance')
    expect(browseHref(parseBrowseParams({ sort: 'distance' }, pune), { area: undefined })).toBe(
      '/marketplace',
    )
  })

  it('remembers city and radius in a cookie', () => {
    const cookie = areaCookie({ ...pune, radiusKm: 100 })
    expect(cookie).toContain('Max-Age=')
    const value = cookie.split(';')[0].slice(`${AREA_COOKIE}=`.length)
    expect(readAreaCookie(value)).toEqual({ ...pune, radiusKm: 100 })
    expect(areaCookie(null)).toContain('Max-Age=0')
    expect(readAreaCookie('%7Bbroken')).toBeNull()
    expect(readAreaCookie(undefined)).toBeNull()
  })

  it('knows the next wider radius', () => {
    expect(widerRadius(50)).toBe(100)
    expect(widerRadius(500)).toBeNull()
  })

  it('writes a distance buyers can read', () => {
    expect(formatDistance(0.4)).toBe('Under 1 km')
    expect(formatDistance(3.4)).toBe('3 km')
    expect(formatDistance(undefined)).toBeNull()
  })
})
