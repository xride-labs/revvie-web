// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

vi.mock('@/core/runtime-config/server', () => ({
  apiBaseUrl: () => 'https://api.example.test/api',
}))

import { POST } from './route'

const request = (opts: { cookie?: string; body?: string } = {}) =>
  new NextRequest('https://revvie.example.test/chat/stream', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-forwarded-for': '203.0.113.9, 10.0.0.1',
      ...(opts.cookie ? { cookie: opts.cookie } : {}),
    },
    body: opts.body ?? JSON.stringify({ message: 'hi', history: [] }),
  })

afterEach(() => vi.unstubAllGlobals())

describe('POST /chat/stream', () => {
  it('refuses requests without a session cookie and never calls the backend', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const res = await POST(request())
    expect(res.status).toBe(401)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('relays the event stream with the capability header, cookie and client IP', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response('event: done\ndata: {}\n\n', {
        status: 200,
        headers: { 'content-type': 'text/event-stream' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    const res = await POST(request({ cookie: '__Secure-better-auth.session_token=abc' }))

    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('text/event-stream')
    expect(await res.text()).toContain('event: done')
    const [url, init] = fetchMock.mock.calls[0]!
    expect(url).toBe('https://api.example.test/api/ai/chat/stream')
    const sent = init.headers as Headers
    expect(sent.get('x-revvie-client-features')).toBe('a2ui-ext-v1')
    expect(sent.get('cookie')).toContain('session_token=abc')
    expect(sent.get('x-forwarded-for')).toBe('203.0.113.9')
    expect(sent.get('host')).toBeNull()
  })

  it('passes JSON errors (credits, auth) through with their status', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: 'limit', remainingCredits: 0, dailyLimit: 20 }), {
          status: 429,
          headers: { 'content-type': 'application/json' },
        }),
      ),
    )
    const res = await POST(request({ cookie: 'better-auth.session_token=abc' }))
    expect(res.status).toBe(429)
    expect(await res.json()).toMatchObject({ remainingCredits: 0, dailyLimit: 20 })
  })

  it('answers 502 when the backend cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fetch failed')))
    const res = await POST(request({ cookie: 'better-auth.session_token=abc' }))
    expect(res.status).toBe(502)
  })
})
