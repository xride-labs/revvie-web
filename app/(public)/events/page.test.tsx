import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import EventsPage from './page'

const { roles } = vi.hoisted(() => ({ roles: { current: ['USER'] } }))

vi.mock('@/lib/use-auth', () => ({
  useAuth: () => ({
    user: { roles: roles.current },
    isAuthenticated: true,
    isPending: false,
  }),
}))
const empty = { data: { events: [] }, isLoading: false, isFetching: false, isError: false }
vi.mock('@/features/events/api', () => ({
  useGetEventsQuery: () => empty,
  useListPublicEventsQuery: () => empty,
}))

describe('public events page', () => {
  it('does not offer a rider the console-only "Host an event"', () => {
    roles.current = ['USER']
    render(<EventsPage />)
    expect(screen.queryByRole('link', { name: /host an event/i })).toBeNull()
    expect(screen.getAllByRole('link', { name: /my tickets/i }).length).toBeGreaterThan(0)
  })

  it('offers it to a club manager', () => {
    roles.current = ['CLUB_OWNER']
    render(<EventsPage />)
    expect(screen.getAllByRole('link', { name: /host an event/i }).length).toBeGreaterThan(0)
  })
})
