import 'server-only'

import { cache } from 'react'

import { authorize } from '@/core/auth/session'
import { envelopeSchema, friendlyMessage, GatewayError } from '@/core/http/errors'
import { gateway } from '@/core/http/gateway'
import { apiBaseUrl, serverEnv } from '@/core/runtime-config/server'

import { MARKETPLACE_ENDPOINTS } from './endpoints'
import {
  listingDetailResponseSchema,
  myListingsResponseSchema,
  publicListingDetailSchema,
  publicListingsResponseSchema,
  type PublicListingDetail,
  type PublicListingQueryParams,
} from './schemas'

/**
 * Backs the public `/marketplace` page — no session required. The authenticated
 * list was never any more permissive than this anyway (club-only listings are
 * filtered out for every caller), so there's nothing to branch on here.
 */
export async function listListings(params: Partial<PublicListingQueryParams> = {}) {
  return gateway.get({
    path: MARKETPLACE_ENDPOINTS.publicList,
    query: { page: 1, limit: 20, ...params },
    schema: publicListingsResponseSchema,
  })
}

export async function getMyListings(params: { page?: number; status?: string } = {}) {
  const { cookie } = await authorize()

  return gateway.get({
    path: MARKETPLACE_ENDPOINTS.myListings,
    query: params,
    cookie,
    schema: myListingsResponseSchema,
  })
}

export async function getListing(listingId: string) {
  const { cookie } = await authorize()

  return gateway.get({
    path: MARKETPLACE_ENDPOINTS.detail(listingId),
    cookie,
    schema: listingDetailResponseSchema,
  })
}

/**
 * Public listing detail for the `/marketplace/:id` page and its metadata (no session).
 * Returns null when the backend says 404: that covers drafts and club-only listings, which
 * the public route masks as "not found" (a signed-in member or the seller can still load
 * them through the authenticated route on the client). Other failures throw.
 *
 * Uses `fetch` directly rather than `gateway`: the gateway always sends a `cache` option,
 * and Next rejects `cache` together with `next.revalidate`. The 60s revalidate matches the
 * backend's public cache window; `React.cache` dedupes `generateMetadata` and the page.
 */
export const getPublicListing = cache(
  async (listingId: string): Promise<PublicListingDetail | null> => {
    const url = `${apiBaseUrl()}${MARKETPLACE_ENDPOINTS.publicDetail(encodeURIComponent(listingId))}`
    const response = await fetch(url, {
      headers: { Accept: 'application/json' },
      next: { revalidate: 60, tags: [`listing:${listingId}`] },
      signal: AbortSignal.timeout(serverEnv().GATEWAY_TIMEOUT_MS),
    })
    if (response.status === 404 || response.status === 400) return null

    const envelope = envelopeSchema.safeParse(await response.json().catch(() => null))
    if (!response.ok || !envelope.success || !envelope.data.success) {
      throw new GatewayError({
        status: response.ok ? 502 : response.status,
        code: envelope.success ? (envelope.data.error?.code ?? 'request_failed') : 'invalid_response',
        message: friendlyMessage(response.ok ? 502 : response.status),
      })
    }

    const parsed = publicListingDetailSchema.safeParse(envelope.data.data)
    if (!parsed.success) {
      console.error('[marketplace] public listing failed validation', {
        listingId,
        issues: parsed.error.issues.slice(0, 5),
      })
      throw new GatewayError({ status: 502, code: 'contract_mismatch', message: friendlyMessage(502) })
    }
    return parsed.data
  },
)
