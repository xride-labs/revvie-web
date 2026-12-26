import 'server-only'

import { gateway } from '@/core/http/gateway'

import { LANDING_ENDPOINTS } from './endpoints'
import {
  publicEventsResponseSchema,
  publicListingsSummaryResponseSchema,
  type PublicEventSummary,
  type PublicListingSummary,
} from './schemas'

/**
 * Server-side reads for the marketing home's "On Revvie now" section. Both endpoints are
 * public and unauthenticated (`/api/public/*`), so the results are shared by every visitor
 * and cached for five minutes. Failures never throw: the section hides what it could not
 * load, so the landing page never breaks on a backend hiccup.
 */
export const LANDING_REVALIDATE_SECONDS = 300

export type TeaserResult<T> = { ok: true; items: T[] } | { ok: false; items: [] }

export async function getLandingListings(
  limit = 4,
): Promise<TeaserResult<PublicListingSummary>> {
  try {
    const data = await gateway.get({
      path: LANDING_ENDPOINTS.publicListings,
      query: { page: 1, limit },
      schema: publicListingsSummaryResponseSchema,
      cache: 'force-cache',
      next: { revalidate: LANDING_REVALIDATE_SECONDS, tags: ['landing-listings'] },
    })
    return { ok: true, items: data.listings.slice(0, limit) }
  } catch (error) {
    console.warn('[landing] public marketplace teaser unavailable', describe(error))
    return { ok: false, items: [] }
  }
}

export async function getLandingEvents(
  limit = 3,
): Promise<TeaserResult<PublicEventSummary>> {
  try {
    const data = await gateway.get({
      path: LANDING_ENDPOINTS.publicEvents,
      query: { page: 1, limit },
      schema: publicEventsResponseSchema,
      cache: 'force-cache',
      next: { revalidate: LANDING_REVALIDATE_SECONDS, tags: ['landing-events'] },
    })
    return { ok: true, items: data.events.slice(0, limit) }
  } catch (error) {
    console.warn('[landing] public events teaser unavailable', describe(error))
    return { ok: false, items: [] }
  }
}

function describe(error: unknown): string {
  if (error && typeof error === 'object') {
    const e = error as { status?: unknown; code?: unknown; message?: unknown }
    return [e.status, e.code, e.message].filter(Boolean).join(' ')
  }
  return String(error)
}
