import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { EventItem } from '@/features/events/schemas'

import { BookingPanel } from './booking-panel'

const book = vi.hoisted(() => vi.fn())
vi.mock('@/features/events/api', () => ({
  useBookTicketMutation: () => [book, { isLoading: false }],
}))

const tier = {
  id: 't1',
  name: 'Gate',
  price: 300,
  quantity: 50,
  availableQuantity: 40,
  maxPerUser: 3,
}
const pass = (patch: Record<string, unknown> = {}) => ({
  id: 'p1',
  ticketCode: 'TKT-1',
  tierId: 't1',
  status: 'BOOKED',
  tier,
  order: { paymentStatus: 'PENDING_CASH', totalAmount: 300 },
  ...patch,
})
const event = (patch: Record<string, unknown> = {}) =>
  ({
    id: 'ev1',
    title: 'Track day',
    status: 'PLANNED',
    scheduledAt: new Date(Date.now() + 86_400_000).toISOString(),
    ticketTiers: [tier],
    participantCount: 0,
    ...patch,
  }) as unknown as EventItem

const mount = (e: EventItem) => render(<BookingPanel event={e} isAuthenticated />)

describe('booking panel', () => {
  beforeEach(() => book.mockReset())

  it('counts passes already held against the per-rider limit', () => {
    mount(event({ myTickets: [pass(), pass({ id: 'p2' })] }))
    expect(screen.getByRole('button', { name: /one more pass/i })).toBeDisabled()
  })

  it('stops booking once the rider holds the maximum', () => {
    mount(event({ myTickets: [pass(), pass({ id: 'p2' }), pass({ id: 'p3' })] }))
    expect(screen.getByRole('button', { name: /book pass/i })).toBeDisabled()
    expect(screen.getByText(/you have the most passes one rider can book/i)).toBeTruthy()
  })

  it('keeps booking open for six hours after the start when there is no end time', () => {
    mount(event({ scheduledAt: new Date(Date.now() - 3_600_000).toISOString() }))
    expect(screen.queryByText(/has ended/i)).toBeNull()
  })

  it('shows what is still to be paid on passes already held', () => {
    mount(event({ myTickets: [pass()] }))
    expect(screen.getByText(/pay at the gate/i, { selector: 'li *' })).toBeTruthy()
  })

  it('marks passes of a cancelled event as cancelled', () => {
    mount(event({ status: 'CANCELLED', myTickets: [pass()] }))
    expect(screen.getByText(/gate · cancelled/i)).toBeTruthy()
    expect(screen.queryByText(/pay at the gate/i)).toBeNull()
  })

  it('offers no booking on a cancelled event', () => {
    const { container } = mount(event({ status: 'CANCELLED' }))
    expect(container).toBeEmptyDOMElement()
  })

  it('moves the choice off a pass type that has sold out', () => {
    const vip = { ...tier, id: 't2', name: 'VIP', price: 900 }
    const view = mount(event({ ticketTiers: [tier, vip] }))
    expect(screen.getByRole('radio', { name: /gate/i })).toBeChecked()

    view.rerender(
      <BookingPanel
        event={event({ ticketTiers: [{ ...tier, availableQuantity: 0 }, vip] })}
        isAuthenticated
      />,
    )
    expect(screen.getByRole('radio', { name: /vip/i })).toBeChecked()
    expect(screen.getByRole('button', { name: /book pass/i })).toBeEnabled()
  })

  it('offers no pass count once everything is sold out', () => {
    mount(event({ ticketTiers: [{ ...tier, availableQuantity: 0 }] }))
    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled()
    expect(screen.queryByRole('button', { name: /one more pass/i })).toBeNull()
  })

  it('tells the rider what to pay after booking', async () => {
    book.mockReturnValue({
      unwrap: () =>
        Promise.resolve({
          order: { totalAmount: 300, paymentStatus: 'PENDING_CASH' },
          tickets: [pass()],
        }),
    })
    mount(event())
    fireEvent.click(screen.getByRole('button', { name: /book pass/i }))
    expect(await screen.findByText(/pay ₹300 at the gate/i)).toBeTruthy()
  })
})
