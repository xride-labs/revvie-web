import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { INVITE_FORM_ENTRIES, INVITE_FORM_RESPONSE_URL } from '../_lib/invite-form'
import { submitInviteRequest } from './actions'

function form(values: Record<string, string>) {
  const fd = new FormData()
  for (const [k, v] of Object.entries(values)) fd.set(k, v)
  return fd
}

describe('submitInviteRequest', () => {
  const fetchMock = vi.fn()
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('posts a valid request to the Google Form and reports success', async () => {
    fetchMock.mockResolvedValueOnce(new Response('ok', { status: 200 }))
    const state = await submitInviteRequest(
      { status: 'idle' },
      form({ email: 'rider@example.com', role: 'rider', reason: '', bike: '' }),
    )
    expect(state).toEqual({ status: 'success', email: 'rider@example.com' })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe(INVITE_FORM_RESPONSE_URL)
    expect(init.method).toBe('POST')
    expect(new URLSearchParams(init.body).get(INVITE_FORM_ENTRIES.email)).toBe(
      'rider@example.com',
    )
  })

  it('returns field errors and echoes values without calling Google', async () => {
    const state = await submitInviteRequest(
      { status: 'idle' },
      form({ email: 'bad', notes: 'hi' }),
    )
    expect(fetchMock).not.toHaveBeenCalled()
    expect(state.status).toBe('error')
    if (state.status !== 'error') return
    expect(state.fieldErrors?.email).toBeTruthy()
    expect(state.fieldErrors?.role).toBeTruthy()
    expect(state.values?.notes).toBe('hi')
  })

  it('reports a failure honestly when the form intake rejects the request', async () => {
    fetchMock.mockResolvedValueOnce(new Response('bad', { status: 400 }))
    const state = await submitInviteRequest(
      { status: 'idle' },
      form({ email: 'rider@example.com', role: 'club' }),
    )
    expect(state.status).toBe('error')
    if (state.status === 'error') expect(state.message).toMatch(/couldn't send/i)
  })

  it('reports a failure when Google is unreachable', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'))
    const state = await submitInviteRequest(
      { status: 'idle' },
      form({ email: 'rider@example.com', role: 'brand' }),
    )
    expect(state.status).toBe('error')
  })

  it('silently drops honeypot submissions', async () => {
    const state = await submitInviteRequest(
      { status: 'idle' },
      form({ email: 'bot@example.com', role: 'rider', company_website: 'spam.biz' }),
    )
    expect(state.status).toBe('success')
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
