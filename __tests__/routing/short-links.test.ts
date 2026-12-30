import { describe, expect, it, vi } from 'vitest'

import EventShortLink from '@/app/(redirect)/e/[id]/page'
import nextConfig from '@/next.config'

const redirect = vi.hoisted(() => vi.fn())
vi.mock('next/navigation', () => ({ redirect }))

describe('old and short links', () => {
  it('sends /brand-register to business setup', async () => {
    const rules = await nextConfig.redirects?.()
    expect(rules).toContainEqual({
      source: '/brand-register',
      destination: '/brand/onboard',
      permanent: false,
    })
  })

  it('opens the event behind /e/<id>', async () => {
    await EventShortLink({ params: Promise.resolve({ id: 'ev 1' }) })
    expect(redirect).toHaveBeenCalledWith('/events/ev%201')
  })
})
