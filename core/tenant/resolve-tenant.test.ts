import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { clearTenantCache, fetchTenantBySlug } from './resolve-tenant'

/** The envelope `GET /api/tenant/resolve` really sends (200 whether or not it was found). */
const answer = (data: unknown) =>
  vi.fn().mockResolvedValue(new Response(JSON.stringify({ success: true, data })))

describe('fetchTenantBySlug', () => {
  beforeEach(() => clearTenantCache())
  afterEach(() => vi.unstubAllGlobals())

  it('answers null for an address nobody owns', async () => {
    vi.stubGlobal(
      'fetch',
      answer({ found: false, tenant: { type: 'CONSUMER', isConsumer: true } }),
    )
    expect(await fetchTenantBySlug('nosuchclub')).toBeNull()
  })

  it('reads the organisation, its status and the club it points at', async () => {
    vi.stubGlobal(
      'fetch',
      answer({
        found: true,
        tenant: {
          type: 'CLUB',
          organizationId: 'org1',
          slug: 'ktm',
          name: 'KTM',
          status: 'SUSPENDED',
          clubId: 'club1',
        },
      }),
    )
    expect(await fetchTenantBySlug('ktm')).toEqual({
      organizationId: 'org1',
      slug: 'ktm',
      name: 'KTM',
      type: 'CLUB',
      status: 'SUSPENDED',
      entityId: 'club1',
    })
  })

  it('tells an API it could not reach apart from an address nobody owns, and asks again', async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('fetch failed'))
      .mockResolvedValueOnce(new Response('bad gateway', { status: 502 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: { found: false } })))
    vi.stubGlobal('fetch', fetchMock)
    vi.spyOn(console, 'error').mockImplementation(() => {})

    expect(await fetchTenantBySlug('ktm')).toBe('unavailable')
    expect(await fetchTenantBySlug('ktm')).toBe('unavailable')
    expect(await fetchTenantBySlug('ktm')).toBeNull()
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })
})
