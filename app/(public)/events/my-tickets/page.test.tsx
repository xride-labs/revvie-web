import { render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import MyTicketsPage from './page'

const { tickets, auth, replace } = vi.hoisted(() => ({
  tickets: vi.fn(),
  auth: vi.fn(),
  replace: vi.fn(),
}))

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace }) }))
vi.mock('@/lib/use-auth', () => ({ useAuth: () => auth() }))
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
  beforeEach(() => auth.mockReturnValue({ hasSession: true, isPending: false }))

  it('offers a retry, not the sign-in page, when the session cannot be fetched', () => {
    auth.mockReturnValue({
      hasSession: false,
      isPending: false,
      loadError: new Error('down'),
      retry: vi.fn(),
    })
    tickets.mockReturnValue({ data: undefined })
    render(<MyTicketsPage />)

    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument()
    expect(replace).not.toHaveBeenCalled()
  })

  it('keeps a cancelled event out of Upcoming and never calls its pass ready', () => {
    tickets.mockReturnValue({ data: [ticket('PLANNED'), ticket('CANCELLED')] })
    render(<MyTicketsPage />)

    const upcoming = screen.getByRole('region', { name: 'Upcoming' })
    expect(within(upcoming).queryByText('CANCELLED ride')).toBeNull()

    const cancelled = screen.getByRole('region', { name: 'Cancelled' })
    expect(within(cancelled).getByText('CANCELLED ride')).toBeInTheDocument()
    expect(within(cancelled).queryByText('Ready')).toBeNull()
    expect(within(cancelled).queryByText(/at the gate/i)).toBeNull()
    expect(screen.getAllByText('Ready')).toHaveLength(1)
  })

  it('says what an unpaid pass still needs instead of "Ready"', () => {
    const due = ticket('PLANNED')
    tickets.mockReturnValue({
      data: [{ ...due, order: { ...due.order, paymentStatus: 'PENDING_CASH' } }],
    })
    render(<MyTicketsPage />)

    expect(screen.getByText('Pay at the gate')).toBeInTheDocument()
    expect(screen.queryByText('Ready')).toBeNull()
  })
})
