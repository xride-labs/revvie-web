import { render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import MyTicketsPage from './page'

const { tickets } = vi.hoisted(() => ({ tickets: vi.fn() }))

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn() }) }))
vi.mock('@/lib/use-auth', () => ({
  useAuth: () => ({ hasSession: true, isPending: false }),
}))
vi.mock('@/features/events/api', () => ({ useGetMyTicketsQuery: () => tickets() }))

const ticket = (status: string) => ({
  id: `t-${status}`,
  ticketCode: `TKT-${status}`,
  eventId: `ev-${status}`,
  status: 'BOOKED',
  order: { orderNumber: 'ORD-1', paymentMethod: 'CASH' },
  event: {
    id: `ev-${status}`,
    title: `${status} ride`,
    status,
    scheduledAt: new Date(Date.now() + 86_400_000).toISOString(),
  },
})

describe('my tickets', () => {
  it('keeps a cancelled event out of Upcoming and never calls its pass ready', () => {
    tickets.mockReturnValue({ data: [ticket('PLANNED'), ticket('CANCELLED')] })
    render(<MyTicketsPage />)

    const upcoming = screen.getByRole('region', { name: 'Upcoming' })
    expect(within(upcoming).queryByText('CANCELLED ride')).toBeNull()

    const cancelled = screen.getByRole('region', { name: 'Cancelled' })
    expect(within(cancelled).getByText('CANCELLED ride')).toBeInTheDocument()
    expect(within(cancelled).queryByText('Ready')).toBeNull()
    expect(within(cancelled).queryByText(/cash at the gate/i)).toBeNull()
    expect(screen.getAllByText('Ready')).toHaveLength(1)
  })
})
