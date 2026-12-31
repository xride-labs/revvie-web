import type { MetadataRoute } from 'next'

import { SITE } from '@/config/site'
import { getLandingEvents, getLandingListings } from '@/features/landing/server'

/** Legal pages change only when their text does; keep in step with their "Last updated". */
const LEGAL_UPDATED = new Date('2026-12-31T00:00:00Z')

type Entry = MetadataRoute.Sitemap[number]

/**
 * Public, unauthenticated pages only (see robots.ts for what is excluded). Public event and
 * listing detail pages come from the same cached public endpoints as the home page; if the
 * backend is unreachable the static routes are still served.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date()
  const url = (path: string) => `${SITE.url}${path}`

  const staticRoutes: Entry[] = [
    { url: url('/'), lastModified: now, changeFrequency: 'weekly', priority: 1 },
    { url: url('/download'), lastModified: now, changeFrequency: 'daily', priority: 0.8 },
    { url: url('/events'), lastModified: now, changeFrequency: 'daily', priority: 0.7 },
    {
      url: url('/marketplace'),
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.7,
    },
    { url: url('/about'), lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    {
      url: url('/contact'),
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    { url: url('/launch'), lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    {
      url: url('/launch/interest'),
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.4,
    },
    {
      url: url('/terms'),
      lastModified: LEGAL_UPDATED,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: url('/privacy'),
      lastModified: LEGAL_UPDATED,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: url('/refund'),
      lastModified: LEGAL_UPDATED,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: url('/ranking'),
      lastModified: LEGAL_UPDATED,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: url('/child-safety'),
      lastModified: LEGAL_UPDATED,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: url('/delete-account'),
      lastModified: LEGAL_UPDATED,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
  ]

  const [events, listings] = await Promise.all([
    getLandingEvents(50),
    getLandingListings(50),
  ])

  const eventRoutes: Entry[] = events.items.map((e) => ({
    url: url(`/events/${e.id}`),
    changeFrequency: 'daily',
    priority: 0.5,
  }))
  const listingRoutes: Entry[] = listings.items.map((l) => ({
    url: url(`/marketplace/${l.id}`),
    lastModified: l.createdAt ? safeDate(l.createdAt) : undefined,
    changeFrequency: 'weekly',
    priority: 0.4,
  }))

  return [...staticRoutes, ...eventRoutes, ...listingRoutes]
}

function safeDate(iso: string): Date | undefined {
  const t = Date.parse(iso)
  return Number.isNaN(t) ? undefined : new Date(t)
}
