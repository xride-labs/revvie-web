import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import HostingEventsPage from './page'

const events = vi.hoisted(() => ({ value: [] as unknown[] }))

vi.mock('@/contexts/club-context', () => ({ useClubContext: () => ({ club: null }) }))
vi.mock('@/features/events/api', () => ({
  useGetEventsQuery: () => ({
    data: { events: events.value, total: events.value.length },
    refetch: vi.fn(),
  }),
}))

describe('hosted events', () => {
  it('marks a cancelled event', () => {
    events.value = [
      {
        id: 'ev1',
        title: 'Track day',
        status: 'CANCELLED',
        visibility: 'PUBLIC',
        scheduledAt: '2027-02-01T03:00:00Z',
        participantCount: 0,
        isHost: true,
      },
    ]
    render(<HostingEventsPage />)
    expect(screen.getByText('Cancelled')).toBeTruthy()
  })
})
