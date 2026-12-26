import { describe, expect, it } from 'vitest'

import eventsFixture from './__fixtures__/public-events.json'
import listingsFixture from './__fixtures__/public-listings.json'
import {
  publicEventsResponseSchema,
  publicListingsSummaryResponseSchema,
} from './schemas'

describe('publicEventsResponseSchema', () => {
  it('parses a GET /public/events payload and keeps only what the teaser renders', () => {
    const result = publicEventsResponseSchema.safeParse(eventsFixture)
    expect(result.success, JSON.stringify(result.error?.issues, null, 2)).toBe(true)
    const [first, second] = result.data!.events
    expect(first.club?.name).toBe('Test Riders Club')
    expect('ticketTiers' in first).toBe(false)
    expect(second.club).toBeNull()
    expect(second.location).toBeNull()
  })

  it('rejects an event without a schedule', () => {
    const bad = { events: [{ id: 'x', title: 'No date' }] }
    expect(publicEventsResponseSchema.safeParse(bad).success).toBe(false)
  })
})

describe('publicListingsSummaryResponseSchema', () => {
  it('parses a GET /public/marketplace payload', () => {
    const result = publicListingsSummaryResponseSchema.safeParse(listingsFixture)
    expect(result.success, JSON.stringify(result.error?.issues, null, 2)).toBe(true)
    expect(result.data!.listings).toHaveLength(2)
    expect(result.data!.listings[1].images).toEqual([])
  })

  it('defaults a missing images array instead of failing the whole teaser', () => {
    const result = publicListingsSummaryResponseSchema.parse({
      listings: [{ id: 'a', title: 'Helmet', price: 1000, currency: 'INR' }],
    })
    expect(result.listings[0].images).toEqual([])
  })
})
