import { configureStore } from '@reduxjs/toolkit'
import { describe, expect, it, vi } from 'vitest'

import { eventMoneyApi } from './_lib/money-api'

const sent = vi.hoisted(() => [] as unknown[])
vi.mock('@/core/store/api/axios-base-query', () => ({
  axiosBaseQuery: () => async (args: unknown) => {
    sent.push(args)
    return { data: {} }
  },
}))

const store = configureStore({
  reducer: { [eventMoneyApi.reducerPath]: eventMoneyApi.reducer },
  middleware: (get) => get().concat(eventMoneyApi.middleware),
})

describe('gate requests', () => {
  it('holds an unpaid pass on a plain scan and records the cash when told to', async () => {
    const { checkInPass, collectOrderCash } = eventMoneyApi.endpoints
    await store.dispatch(checkInPass.initiate({ eventId: 'e1', ticketCode: 'T1' }))
    await store.dispatch(
      checkInPass.initiate({ eventId: 'e1', ticketCode: 'T1', collectCash: true }),
    )
    await store.dispatch(collectOrderCash.initiate({ eventId: 'e1', orderId: 'o1' }))
    expect(sent).toEqual([
      {
        url: '/events/e1/validate-ticket',
        method: 'POST',
        body: { ticketCode: 'T1', holdIfDue: true },
      },
      {
        url: '/events/e1/validate-ticket',
        method: 'POST',
        body: { ticketCode: 'T1', collectCash: true },
      },
      { url: '/events/e1/orders/o1/collect', method: 'POST' },
    ])
  })
})
