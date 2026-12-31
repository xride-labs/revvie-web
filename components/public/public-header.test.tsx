import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { PublicHeader } from './public-header'

const auth = vi.hoisted(() => ({
  state: { user: null, isAuthenticated: false, isPending: true },
}))

vi.mock('next/navigation', () => ({ usePathname: () => '/about' }))
vi.mock('@/lib/use-auth', () => ({ useAuth: () => auth.state }))

describe('PublicHeader', () => {
  it('offers sign-in only once the session is known to be missing', () => {
    const { rerender } = render(<PublicHeader />)
    expect(screen.queryByRole('link', { name: 'Sign in' })).toBeNull()

    auth.state = { user: null, isAuthenticated: false, isPending: false }
    rerender(<PublicHeader />)
    expect(screen.getByRole('link', { name: 'Sign in' })).toBeTruthy()
  })
})
