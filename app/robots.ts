import type { MetadataRoute } from 'next'

import { SITE } from '@/config/site'

/**
 * Everything under these prefixes needs a session (enforced in `proxy.ts` and
 * `core/auth/session.ts`) or is private by nature. Disallowing them is a courtesy to
 * well-behaved crawlers, not the access control. Public browsing stays crawlable:
 * /events, /events/:id, /marketplace and /marketplace/:id work without an account.
 */
const DISALLOWED = [
  '/admin',
  '/api/',
  '/home',
  '/chat',
  '/clubs',
  '/rides',
  '/expenses',
  '/events/create',
  '/events/my-tickets',
  '/events/hosting',
  '/events/*/manage',
  '/events/*/edit',
  '/notifications',
  '/continue',
  '/marketplace/create',
  '/business',
  '/profile',
  '/brand',
  // Personal invite codes are shareable but not for search results.
  '/i/',
  '/tenant-not-found',
  '/tenant-suspended',
  '/tenant-unavailable',
]

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: DISALLOWED,
    },
    sitemap: `${SITE.url}/sitemap.xml`,
  }
}
