import { describe, expect, it, vi } from 'vitest'

vi.mock('@/features/landing/server', () => ({
  getLandingEvents: vi.fn(async () => ({
    ok: true,
    items: [{ id: 'evt1', title: 'Ride', scheduledAt: '2027-01-10T01:00:00.000Z' }],
  })),
  getLandingListings: vi.fn(async () => ({ ok: false, items: [] })),
}))

import robots from '@/app/robots'
import sitemap from '@/app/sitemap'
import { legalAnchor } from '@/components/landing/legal-layout'

describe('robots', () => {
  it('keeps public browsing crawlable and private areas out', () => {
    const rules = robots().rules
    const rule = Array.isArray(rules) ? rules[0] : rules
    const disallow = rule.disallow as string[]
    expect(disallow).not.toContain('/marketplace')
    expect(disallow).not.toContain('/events')
    expect(disallow).toEqual(
      expect.arrayContaining([
        '/admin',
        '/api/',
        '/home',
        '/brand',
        '/marketplace/create',
        '/i/',
      ]),
    )
  })
})

describe('sitemap', () => {
  it('lists the public pages and real event URLs, and survives a failed listings fetch', async () => {
    const entries = await sitemap()
    const paths = entries.map((e) => new URL(e.url).pathname)
    expect(paths).toEqual(
      expect.arrayContaining([
        '/',
        '/download',
        '/events',
        '/marketplace',
        '/about',
        '/contact',
        '/terms',
        '/privacy',
        '/refund',
        '/child-safety',
        '/delete-account',
        '/events/evt1',
      ]),
    )
    expect(paths).not.toContain('/login')
    expect(paths.some((p) => p.startsWith('/marketplace/'))).toBe(false)
  })
})

describe('legalAnchor', () => {
  it('builds stable anchors from numbered headings', () => {
    expect(legalAnchor('2. Information we collect')).toBe('information-we-collect')
    expect(legalAnchor('9. Your rights under DPDPA 2023')).toBe(
      'your-rights-under-dpdpa-2023',
    )
    expect(legalAnchor("10. Children's privacy")).toBe('children-s-privacy')
    expect(legalAnchor('5.1 Monthly subscriptions')).toBe('monthly-subscriptions')
  })
})
