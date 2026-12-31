import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'
import { proxy } from './proxy'
import * as resolveTenantModule from './core/tenant/resolve-tenant'

describe('Next.js Proxy Subdomain Routing', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    delete process.env.ROOT_DOMAIN
    delete process.env.NEXT_PUBLIC_ROOT_DOMAIN
    delete process.env.WEB_DISABLED
    delete process.env.NEXT_PUBLIC_WEB_DISABLED
  })

  it('allows consumer requests on root domain to pass through', async () => {
    const req = new NextRequest('http://revvie.app/home', {
      headers: { host: 'revvie.app' },
    })
    const res = await proxy(req)
    // Passes through (not a rewrite to /admin or /tenant-*)
    const rewriteHeader = res.headers.get('x-middleware-rewrite')
    expect(rewriteHeader).toBeNull()
  })

  it('rewrites platform requests on admin.revvie.app to /admin', async () => {
    const req = new NextRequest('http://admin.revvie.app/', {
      headers: { host: 'admin.revvie.app' },
    })
    const res = await proxy(req)
    const rewriteHeader = res.headers.get('x-middleware-rewrite')
    expect(rewriteHeader).toContain('/admin')
  })

  it('rewrites platform requests on admin.revvie.app/users to /admin/users', async () => {
    const req = new NextRequest('http://admin.revvie.app/users', {
      headers: {
        host: 'admin.revvie.app',
        cookie: 'revvie.session_token=test-session',
      },
    })
    const res = await proxy(req)
    const rewriteHeader = res.headers.get('x-middleware-rewrite')
    expect(rewriteHeader).toContain('/admin/users')
  })

  it('keeps non-route admin prefixes inside the admin namespace', async () => {
    const req = new NextRequest('http://admin.revvie.app/adminish', {
      headers: {
        host: 'admin.revvie.app',
        cookie: 'revvie.session_token=test-session',
      },
    })
    const res = await proxy(req)
    const rewriteHeader = res.headers.get('x-middleware-rewrite')
    expect(rewriteHeader).toContain('/admin/adminish')
  })

  it('rewrites club tenant /dashboard to /clubs/[entityId] with tenant headers', async () => {
    vi.spyOn(resolveTenantModule, 'fetchTenantBySlug').mockResolvedValueOnce({
      organizationId: 'org-club-1',
      slug: 'ktm-bangalore',
      name: 'KTM Bangalore Riders',
      type: 'CLUB',
      status: 'ACTIVE',
      entityId: 'club-123',
    })

    const req = new NextRequest('http://ktm-bangalore.revvie.app/dashboard', {
      headers: { host: 'ktm-bangalore.revvie.app' },
    })
    const res = await proxy(req)
    const rewriteHeader = res.headers.get('x-middleware-rewrite')
    expect(rewriteHeader).toContain('/clubs/club-123')
  })

  it('offers another try when the API cannot be asked about a subdomain', async () => {
    vi.spyOn(resolveTenantModule, 'fetchTenantBySlug').mockResolvedValueOnce('unavailable')
    const req = new NextRequest('http://ktm.revvie.app/', {
      headers: { host: 'ktm.revvie.app' },
    })
    const res = await proxy(req)
    expect(res.headers.get('x-middleware-rewrite')).toContain('/tenant-unavailable')
  })

  it('rewrites unknown tenant subdomain to /tenant-not-found', async () => {
    vi.spyOn(resolveTenantModule, 'fetchTenantBySlug').mockResolvedValueOnce(null)

    const req = new NextRequest('http://unknown-club.revvie.app/', {
      headers: { host: 'unknown-club.revvie.app' },
    })
    const res = await proxy(req)
    const rewriteHeader = res.headers.get('x-middleware-rewrite')
    expect(rewriteHeader).toContain('/tenant-not-found')
  })

  it('rewrites suspended tenant subdomain to /tenant-suspended', async () => {
    vi.spyOn(resolveTenantModule, 'fetchTenantBySlug').mockResolvedValueOnce({
      organizationId: 'org-suspended-1',
      slug: 'banned-club',
      name: 'Banned Club',
      type: 'CLUB',
      status: 'SUSPENDED',
      entityId: 'club-999',
    })

    const req = new NextRequest('http://banned-club.revvie.app/', {
      headers: { host: 'banned-club.revvie.app' },
    })
    const res = await proxy(req)
    const rewriteHeader = res.headers.get('x-middleware-rewrite')
    expect(rewriteHeader).toContain('/tenant-suspended')
  })

  it('rewrites brand tenant /dashboard to /brand/dashboard', async () => {
    vi.spyOn(resolveTenantModule, 'fetchTenantBySlug').mockResolvedValueOnce({
      organizationId: 'org-brand-1',
      slug: 'ktm',
      name: 'KTM Official',
      type: 'BRAND',
      status: 'ACTIVE',
      entityId: 'brand-101',
    })

    const req = new NextRequest('http://ktm.revvie.app/dashboard', {
      headers: {
        host: 'ktm.revvie.app',
        cookie: 'revvie.session_token=test-session',
      },
    })
    const res = await proxy(req)
    const rewriteHeader = res.headers.get('x-middleware-rewrite')
    expect(rewriteHeader).toContain('/brand/dashboard')
  })

  it('rewrites nested brand pages into the brand portal', async () => {
    vi.spyOn(resolveTenantModule, 'fetchTenantBySlug').mockResolvedValueOnce({
      organizationId: 'org-brand-1',
      slug: 'ktm',
      name: 'KTM Official',
      type: 'BRAND',
      status: 'ACTIVE',
      entityId: 'brand-101',
    })

    const req = new NextRequest('http://ktm.revvie.app/products/create', {
      headers: {
        host: 'ktm.revvie.app',
        cookie: 'revvie.session_token=test-session',
      },
    })
    const res = await proxy(req)
    const rewriteHeader = res.headers.get('x-middleware-rewrite')
    expect(rewriteHeader).toContain('/brand/products/create')
  })

  it('works seamlessly on staging domain revvie.xride-labs.in', async () => {
    vi.spyOn(resolveTenantModule, 'fetchTenantBySlug').mockResolvedValueOnce({
      organizationId: 'org-club-stage',
      slug: 'ktm-bangalore',
      name: 'KTM Bangalore',
      type: 'CLUB',
      status: 'ACTIVE',
      entityId: 'club-stage-1',
    })

    const req = new NextRequest('http://ktm-bangalore.revvie.xride-labs.in/dashboard', {
      headers: { host: 'ktm-bangalore.revvie.xride-labs.in' },
    })
    const res = await proxy(req)
    const rewriteHeader = res.headers.get('x-middleware-rewrite')
    expect(rewriteHeader).toContain('/clubs/club-stage-1')
  })

  it('ignores the retired WEB_DISABLED launch gate so the public site stays reachable', async () => {
    process.env.WEB_DISABLED = 'true'
    process.env.NEXT_PUBLIC_WEB_DISABLED = 'true'
    for (const path of ['/', '/download', '/about', '/marketplace']) {
      const req = new NextRequest(`http://revvie.app${path}`, {
        headers: { host: 'revvie.app' },
      })
      const res = await proxy(req)
      expect(res.headers.get('location')).toBeNull()
      expect(res.headers.get('x-middleware-rewrite')).toBeNull()
    }
  })

  it('sends signed-out visitors of console routes to /login with a next param', async () => {
    for (const path of [
      '/home',
      '/expenses',
      '/events/create',
      '/marketplace/create',
      '/brand/dashboard',
    ]) {
      const req = new NextRequest(`http://revvie.app${path}`, {
        headers: { host: 'revvie.app' },
      })
      const res = await proxy(req)
      const location = res.headers.get('location')
      expect(location).toContain('/login')
      expect(location).toContain(`next=${encodeURIComponent(path)}`)
    }
  })

  it('keeps public events and marketplace browsing open when signed out', async () => {
    for (const path of [
      '/events',
      '/events/evt-1',
      '/marketplace',
      '/marketplace/lst-1',
    ]) {
      const req = new NextRequest(`http://revvie.app${path}`, {
        headers: { host: 'revvie.app' },
      })
      const res = await proxy(req)
      expect(res.headers.get('location')).toBeNull()
    }
  })

  it('redirects signed-out admin sub-routes to /admin on the root domain', async () => {
    const req = new NextRequest('http://revvie.app/admin/users', {
      headers: { host: 'revvie.app' },
    })
    const res = await proxy(req)
    expect(res.headers.get('location')).toMatch(/\/admin$/)
  })

  it('sends signed-out visitors of tenant manage and brand pages to /login', async () => {
    vi.spyOn(resolveTenantModule, 'fetchTenantBySlug').mockResolvedValueOnce({
      organizationId: 'org-club-1',
      slug: 'ktm-bangalore',
      name: 'KTM Bangalore',
      type: 'CLUB',
      status: 'ACTIVE',
      entityId: 'club-1',
    })
    const manage = await proxy(
      new NextRequest('http://ktm-bangalore.revvie.app/manage', {
        headers: { host: 'ktm-bangalore.revvie.app' },
      }),
    )
    expect(new URL(manage.headers.get('location') ?? '').pathname).toBe('/login')

    vi.spyOn(resolveTenantModule, 'fetchTenantBySlug').mockResolvedValueOnce({
      organizationId: 'org-brand-1',
      slug: 'ktm',
      name: 'KTM Official',
      type: 'BRAND',
      status: 'ACTIVE',
      entityId: 'brand-101',
    })
    const brand = await proxy(
      new NextRequest('http://ktm.revvie.app/dashboard', {
        headers: { host: 'ktm.revvie.app' },
      }),
    )
    expect(new URL(brand.headers.get('location') ?? '').pathname).toBe('/login')
  })
})
