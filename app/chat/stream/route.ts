import { NextResponse, type NextRequest } from 'next/server'

import { apiBaseUrl } from '@/core/runtime-config/server'

/**
 * Same-origin relay for the Revvie AI answer stream (POST /chat/stream → backend
 * POST /api/ai/chat/stream, server-sent events).
 *
 * Why not the shared BFF (`/api/gw`)? Two reasons:
 *  1. Its 15s `GATEWAY_TIMEOUT_MS` also aborts the response body, and an agent turn that runs
 *     tools streams for longer than that.
 *  2. The backend only sends rich UI (tables, charts, stats) to clients that declare
 *     `X-Revvie-Client-Features: a2ui-ext-v1`. Calling the API origin straight from the browser
 *     cannot send that header (it is not in the backend's CORS allow-list); same-origin can.
 *
 * Only this one path is relayed. The upstream request is tied to the browser's request, so
 * "Stop" (or closing the tab) cancels it and the backend refunds a turn that produced nothing.
 */

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
// Agent turns with several tool calls can run for minutes.
export const maxDuration = 300

const CLIENT_FEATURES = 'a2ui-ext-v1'
/** Upper bound for message + history; the backend applies its own (stricter) limits. */
const MAX_BODY_BYTES = 1_000_000
/** Time allowed until the backend answers with headers. The stream itself is not timed. */
const CONNECT_TIMEOUT_MS = 30_000

const STRIPPED_REQUEST_HEADERS = new Set([
  'host',
  'connection',
  'keep-alive',
  'transfer-encoding',
  'upgrade',
  'proxy-authorization',
  'proxy-authenticate',
  'te',
  'trailer',
  'content-length',
  'accept-encoding',
])

function hasSessionCookie(request: NextRequest): boolean {
  return request.cookies
    .getAll()
    .some(({ name, value }) => name.endsWith('session_token') && value.length > 0)
}

function clientIp(request: NextRequest): string | null {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0]?.trim() ?? null
  return request.headers.get('x-real-ip')
}

const jsonError = (status: number, error: string, message: string) =>
  NextResponse.json({ error, message }, { status, headers: { 'cache-control': 'no-store' } })

export async function POST(request: NextRequest): Promise<Response> {
  if (!hasSessionCookie(request)) {
    return jsonError(401, 'unauthorized', 'Sign in to use Revvie AI.')
  }

  const body = await request.arrayBuffer()
  if (body.byteLength === 0 || body.byteLength > MAX_BODY_BYTES) {
    return jsonError(400, 'bad_request', 'That message is empty or too long.')
  }

  const headers = new Headers()
  for (const [key, value] of request.headers) {
    if (!STRIPPED_REQUEST_HEADERS.has(key.toLowerCase())) headers.set(key, value)
  }
  headers.set('content-type', 'application/json')
  headers.set('accept', 'text/event-stream')
  headers.set('x-revvie-client-features', CLIENT_FEATURES)
  // Same per-user IP handling as the BFF, so the backend's per-IP rate limit sees the rider.
  const ip = clientIp(request)
  if (ip) {
    headers.set('x-forwarded-for', ip)
    headers.set('x-real-ip', ip)
  }
  headers.set('x-forwarded-host', request.nextUrl.host)
  headers.set('x-forwarded-proto', request.nextUrl.protocol.replace(':', ''))

  const upstreamAbort = new AbortController()
  const onClientAbort = () => upstreamAbort.abort()
  request.signal.addEventListener('abort', onClientAbort, { once: true })
  const connectTimer = setTimeout(() => upstreamAbort.abort(), CONNECT_TIMEOUT_MS)

  let upstream: Response
  try {
    upstream = await fetch(`${apiBaseUrl()}/ai/chat/stream`, {
      method: 'POST',
      headers,
      body,
      signal: upstreamAbort.signal,
      redirect: 'manual',
      cache: 'no-store',
    })
  } catch {
    clearTimeout(connectTimer)
    request.signal.removeEventListener('abort', onClientAbort)
    if (request.signal.aborted) return new Response(null, { status: 499 })
    return jsonError(502, 'network_error', "Couldn't reach Revvie AI. Please try again.")
  } finally {
    clearTimeout(connectTimer)
  }

  const type = upstream.headers.get('content-type') ?? ''
  if (!upstream.ok || !upstream.body || !type.includes('text/event-stream')) {
    request.signal.removeEventListener('abort', onClientAbort)
    // Errors before streaming (401, 429 credits, 400...) are JSON: pass status and body through.
    const text = await upstream.text().catch(() => '')
    return new Response(text || JSON.stringify({ error: 'upstream_error' }), {
      status: upstream.status >= 400 ? upstream.status : 502,
      headers: {
        'content-type': upstream.headers.get('content-type') || 'application/json',
        'cache-control': 'no-store',
      },
    })
  }

  return new Response(upstream.body, {
    status: 200,
    headers: {
      'content-type': 'text/event-stream; charset=utf-8',
      'cache-control': 'no-cache, no-transform',
      'x-accel-buffering': 'no',
    },
  })
}
