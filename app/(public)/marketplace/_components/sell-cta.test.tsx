import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { SellCta } from './sell-cta'

const clubs = vi.hoisted(() => ({ items: [] as { role: string; roleDetails?: { slug: string } }[] }))

vi.mock('@/lib/use-auth', () => ({
  useAuth: () => ({ user: { id: 'u1', roles: ['RIDER'] }, isPending: false }),
}))
vi.mock('@/features/clubs/api', () => ({
  useGetMyClubsQuery: () => ({ data: { items: clubs.items } }),
}))

describe('SellCta', () => {
  it('offers the form to a rider who was made a club admin', () => {
    clubs.items = [{ role: 'Club Admin', roleDetails: { slug: 'admin' } }]
    render(<SellCta />)
    expect(screen.getByRole('link', { name: /list an item/i }).getAttribute('href')).toBe(
      '/marketplace/create',
    )
  })

  it('stays hidden for a rider who only rides with a club', () => {
    clubs.items = [{ role: 'Club Member', roleDetails: { slug: 'member' } }]
    render(<SellCta />)
    expect(screen.queryByRole('link', { name: /list an item/i })).toBeNull()
  })
})
