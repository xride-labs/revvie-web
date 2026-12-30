import { eventsApi } from '@/core/store/api/services'
import { EVENT_ENDPOINTS } from '@/features/events/endpoints'
import type {
  EventMetrics,
  EventOrder,
  ValidateTicketResult,
} from '@/features/events/schemas'

/** Cash at the gate (backend `event.routes.ts`: validate-ticket, collect, metrics). */

export type MoneyMetrics = EventMetrics & { cashDue?: number; cashCollected?: number }

export type GateResult = ValidateTicketResult & {
  /** The pass was not admitted: the money has to be taken first. */
  paymentDue?: boolean
  /** For the whole order, which may cover several passes. */
  payment?: { orderId: string; amountDue: number; passes: number }
}

export const eventMoneyApi = eventsApi.injectEndpoints({
  endpoints: (build) => ({
    checkInPass: build.mutation<
      GateResult,
      { eventId: string; ticketCode: string; collectCash?: boolean }
    >({
      query: ({ eventId, ticketCode, collectCash }) => ({
        url: EVENT_ENDPOINTS.validateTicket(eventId),
        method: 'POST',
        body: {
          ticketCode,
          ...(collectCash ? { collectCash: true } : { holdIfDue: true }),
        },
      }),
      invalidatesTags: (_result, _error, { eventId }) => [
        { type: 'EventMetrics', id: eventId },
      ],
    }),
    collectOrderCash: build.mutation<EventOrder, { eventId: string; orderId: string }>({
      query: ({ eventId, orderId }) => ({
        url: `/events/${eventId}/orders/${orderId}/collect`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, { eventId }) => [
        { type: 'EventMetrics', id: eventId },
      ],
    }),
  }),
})

export const { useCheckInPassMutation, useCollectOrderCashMutation } = eventMoneyApi
