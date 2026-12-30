import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import ManageEventPage from './page'

const state = vi.hoisted(() => ({
  event: {} as Record<string, unknown>,
  metrics: {} as Record<string, unknown>,
  checkIn: vi.fn(),
  collect: vi.fn(),
}))

vi.mock('next/navigation', () => ({ useParams: () => ({ id: 'ev1' }) }))
vi.mock('@/features/events/api', () => ({
  useGetEventQuery: () => ({ data: state.event, isLoading: false, isError: false }),
  useGetEventMetricsQuery: () => ({ data: state.metrics, isError: false }),
  useDeleteEventMutation: () => [vi.fn(), { isLoading: false }],
}))
vi.mock('./_lib/money-api', () => ({
  useCheckInPassMutation: () => [state.checkIn, { isLoading: false }],
  useCollectOrderCashMutation: () => [state.collect, { isLoading: false }],
}))
vi.mock('@/components/patterns/share-button', () => ({ ShareButton: () => null }))

const resolved = (value: unknown) => ({ unwrap: () => Promise.resolve(value) })

const order = (patch: Record<string, unknown>) => ({
  id: 'o1',
  orderNumber: 'EVT-1',
  totalAmount: 600,
  organiserEarnings: 600,
  paymentMethod: 'CASH',
  paymentStatus: 'PENDING_CASH',
  user: { id: 'u2', name: 'Ravi' },
  ...patch,
})

beforeEach(() => {
  state.checkIn.mockReset()
  state.collect.mockReset()
  state.event = {
    id: 'ev1',
    title: 'Track day',
    scheduledAt: '2027-02-01T03:00:00Z',
    status: 'PLANNED',
    visibility: 'PUBLIC',
    isHost: true,
    participantCount: 2,
  }
  state.metrics = {
    totalTicketsSold: 3,
    totalOrders: 2,
    checkedInCount: 0,
    grossRevenue: 900,
    cashDue: 600,
    cashCollected: 300,
    tiers: [],
    recentTickets: [],
    recentOrders: [
      order({}),
      order({
        id: 'o2',
        orderNumber: 'EVT-2',
        totalAmount: 300,
        paymentStatus: 'COMPLETED',
      }),
    ],
  }
})

describe('money at the gate', () => {
  it('shows what is due instead of a "You get" column', () => {
    render(<ManageEventPage />)
    expect(screen.queryByText(/you get/i)).toBeNull()
    const stat = screen.getByText('Cash due at the gate').closest('div') as HTMLElement
    expect(stat.parentElement).toHaveTextContent('₹600')
    expect(screen.getByText(/₹300 collected/)).toBeTruthy()
  })

  it('marks cash collected only after a confirm, and only for unpaid orders', async () => {
    state.collect.mockReturnValue(resolved({}))
    render(<ManageEventPage />)
    expect(screen.getAllByRole('button', { name: /mark collected/i })).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: /mark collected/i }))
    expect(state.collect).not.toHaveBeenCalled()
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveTextContent('₹600')
    expect(dialog).toHaveTextContent('Ravi')
    fireEvent.click(within(dialog).getByRole('button', { name: /mark collected/i }))
    await waitFor(() =>
      expect(state.collect).toHaveBeenCalledWith({ eventId: 'ev1', orderId: 'o1' }),
    )
  })

  // Before pay-at-the-gate, the server stored any paid pass not marked cash as COMPLETED.
  it('does not claim that money nobody recorded was paid', () => {
    state.metrics = {
      ...state.metrics,
      recentOrders: [
        order({ paymentMethod: 'FREE', paymentStatus: 'COMPLETED' }),
        order({ id: 'o2', paymentMethod: 'UPI', paymentStatus: 'COMPLETED' }),
      ],
    }
    render(<ManageEventPage />)
    expect(screen.getByText('Not recorded')).toBeTruthy()
    expect(screen.getByText('UPI, not verified')).toBeTruthy()
    expect(screen.queryByText(/paid by upi/i)).toBeNull()
  })

  it('does not ask for money on a cancelled event', () => {
    state.event = { ...state.event, status: 'CANCELLED' }
    render(<ManageEventPage />)
    expect(screen.queryByRole('button', { name: /mark collected/i })).toBeNull()
    expect(screen.queryByText('Cash due')).toBeNull()
  })

  it('says to collect before admitting an unpaid pass', async () => {
    state.checkIn
      .mockReturnValueOnce(
        resolved({
          valid: false,
          alreadyUsed: false,
          paymentDue: true,
          payment: { orderId: 'o1', amountDue: 600, passes: 2 },
          attendee: { id: 'u2', name: 'Ravi' },
          ticket: { tier: { name: 'Gate' } },
        }),
      )
      .mockReturnValueOnce(
        resolved({
          valid: true,
          alreadyUsed: false,
          attendee: { id: 'u2', name: 'Ravi' },
          ticket: { tier: { name: 'Gate' } },
        }),
      )
    render(<ManageEventPage />)
    const field = screen.getByLabelText('Ticket code')
    field.focus()
    fireEvent.change(field, { target: { value: 'tkt-abcd' } })
    fireEvent.click(screen.getByRole('button', { name: /^check in$/i }))

    expect(await screen.findByText('Collect ₹600 from Ravi')).toBeTruthy()
    expect(screen.getByText(/for 2 passes/)).toBeTruthy()
    expect(screen.queryByText(/is checked in/i)).toBeNull()
    // A phone keyboard left open would sit on "Collected, check in".
    expect(field).not.toHaveFocus()

    fireEvent.click(screen.getByRole('button', { name: /collected, check in/i }))
    await screen.findByText(/ravi is checked in/i)
    // Ready for the next code.
    expect(field).toHaveFocus()
    expect(state.checkIn).toHaveBeenLastCalledWith({
      eventId: 'ev1',
      ticketCode: 'TKT-ABCD',
      collectCash: true,
    })
  })

  it('keeps the pass on screen to try again if recording the cash fails', async () => {
    state.checkIn
      .mockReturnValueOnce(
        resolved({
          valid: false,
          alreadyUsed: false,
          paymentDue: true,
          payment: { orderId: 'o1', amountDue: 600, passes: 1 },
          attendee: { id: 'u2', name: 'Ravi' },
        }),
      )
      .mockReturnValueOnce({ unwrap: () => Promise.reject({ status: 500 }) })
    render(<ManageEventPage />)
    fireEvent.change(screen.getByLabelText('Ticket code'), {
      target: { value: 'tkt-abcd' },
    })
    fireEvent.click(screen.getByRole('button', { name: /^check in$/i }))
    fireEvent.click(await screen.findByRole('button', { name: /collected, check in/i }))

    expect(await screen.findByText(/couldn't record it/i)).toBeTruthy()
    expect(screen.getByRole('button', { name: /collected, check in/i })).toBeEnabled()
  })

  it('tells the host that riders are notified when cancelling', () => {
    render(<ManageEventPage />)
    fireEvent.pointerDown(screen.getByRole('button', { name: /more event actions/i }), {
      button: 0,
      ctrlKey: false,
      pointerType: 'mouse',
    })
    fireEvent.click(screen.getByRole('menuitem', { name: /cancel event/i }))
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveTextContent(/riders with a pass or rsvp are told/i)
    expect(dialog).not.toHaveTextContent(/does not message/i)
  })
})
