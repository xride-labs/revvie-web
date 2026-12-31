import { describe, expect, it } from 'vitest'

import { consumerHref, consumerOriginFromHeaders } from './consumer-url'

const h = (init: Record<string, string>) => new Headers(init)

describe('consumer links from the admin console', () => {
  it('builds the consumer origin on the admin host', () => {
    expect(
      consumerOriginFromHeaders(
        h({ 'x-tenant-type': 'PLATFORM', host: 'admin.revvie.xride-labs.in' }),
      ),
    ).toBe('https://revvie.xride-labs.in')
    expect(
      consumerOriginFromHeaders(
        h({
          'x-tenant-type': 'PLATFORM',
          'x-forwarded-host': 'admin.localhost:3000',
          'x-forwarded-proto': 'http',
        }),
      ),
    ).toBe('http://localhost:3000')
  })

  it('stays relative on the consumer host', () => {
    expect(
      consumerOriginFromHeaders(
        h({ 'x-tenant-type': 'CONSUMER', host: 'revvie.xride-labs.in' }),
      ),
    ).toBe('')
    expect(consumerOriginFromHeaders(h({ host: 'admin.revvie.app' }))).toBe('')
    expect(consumerHref('', '/clubs/abc')).toBe('/clubs/abc')
  })

  it('prefixes only root-relative paths', () => {
    const origin = 'https://revvie.app'
    expect(consumerHref(origin, '/clubs/abc')).toBe('https://revvie.app/clubs/abc')
    expect(consumerHref(origin, '//evil.example/x')).toBe('//evil.example/x')
    expect(consumerHref(origin, 'https://x.example')).toBe('https://x.example')
  })

  it('keeps console paths on the admin host', () => {
    const origin = 'https://revvie.app'
    expect(consumerHref(origin, '/admin/users?user=a')).toBe('/admin/users?user=a')
    expect(consumerHref(origin, '/admin')).toBe('/admin')
    expect(consumerHref(origin, '/administrators')).toBe('https://revvie.app/administrators')
  })
})
