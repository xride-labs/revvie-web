import { eventsApi } from '@/core/store/api/services'
import { EVENT_ENDPOINTS } from './endpoints'
import type {
  BookTicketInput,
  CreateEventInput,
  UpdateEventInput,
  EventItem,
  EventMetrics,
  EventOrder,
  EventsResponse,
  EventTicket,
  ValidateTicketResult,
} from './schemas'

export const eventsApiSlice = eventsApi.injectEndpoints({
  endpoints: (build) => ({
    getEvents: build.query<
      EventsResponse,
      {
        clubId?: string
        category?: string
        visibility?: string
        search?: string
        filter?: string
        timeframe?: string
        page?: number
      } | void
    >({
      query: (params) => ({
        url: EVENT_ENDPOINTS.list,
        params: params || {},
      }),
      providesTags: [{ type: 'EventList', id: 'LIST' }],
    }),

    getEvent: build.query<EventItem, string>({
      query: (id) => ({ url: EVENT_ENDPOINTS.detail(id) }),
      providesTags: (_result, _error, id) => [{ type: 'Event', id }],
    }),

    /**
     * Unauthenticated — PUBLIC-visibility events only, regardless of who's asking.
     * Used by the public `/events` list for signed-out visitors; signed-in visitors
     * keep using `getEvents` above (unchanged — club-only visibility, RSVP state,
     * host/manage links all still work exactly as before).
     */
    listPublicEvents: build.query<
      EventsResponse,
      { category?: string; search?: string; page?: number; limit?: number } | void
    >({
      query: (params) => ({
        url: EVENT_ENDPOINTS.publicList,
        params: params || {},
      }),
      providesTags: [{ type: 'EventList', id: 'PUBLIC' }],
    }),

    /** Unauthenticated — the public `/events/:id` page's data source when signed out. */
    getPublicEvent: build.query<EventItem, string>({
      query: (id) => ({ url: EVENT_ENDPOINTS.publicDetail(id) }),
      providesTags: (_result, _error, id) => [{ type: 'Event', id }],
    }),

    createEvent: build.mutation<EventItem, CreateEventInput>({
      query: (data) => ({
        url: EVENT_ENDPOINTS.create,
        method: 'POST',
        // axiosBaseQuery reads `body`; the old `data` key was silently dropped, so these
        // requests reached the backend with no payload.
        body: data,
      }),
      invalidatesTags: [
        { type: 'EventList', id: 'LIST' },
        { type: 'Event', id: 'MINE' },
      ],
    }),

    updateEvent: build.mutation<EventItem, { id: string; data: UpdateEventInput }>({
      query: ({ id, data }) => ({
        url: EVENT_ENDPOINTS.update(id),
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Event', id },
        { type: 'EventList', id: 'LIST' },
      ],
    }),

    deleteEvent: build.mutation<void, string>({
      query: (id) => ({
        url: EVENT_ENDPOINTS.delete(id),
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'Event', id },
        { type: 'EventMetrics', id },
        { type: 'EventList', id: 'LIST' },
      ],
    }),

    attendEvent: build.mutation<void, string>({
      query: (id) => ({
        url: EVENT_ENDPOINTS.attend(id),
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'Event', id },
        { type: 'EventList', id: 'LIST' },
      ],
    }),

    leaveEvent: build.mutation<void, string>({
      query: (id) => ({
        url: EVENT_ENDPOINTS.leave(id),
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'Event', id },
        { type: 'EventList', id: 'LIST' },
      ],
    }),

    bookTicket: build.mutation<
      { order: EventOrder; tickets: EventTicket[] },
      { eventId: string; data: BookTicketInput }
    >({
      query: ({ eventId, data }) => ({
        url: EVENT_ENDPOINTS.book(eventId),
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (_result, _error, { eventId }) => [
        { type: 'Event', id: eventId },
        { type: 'EventTicket', id: 'MY_TICKETS' },
        { type: 'EventMetrics', id: eventId },
      ],
    }),

    validateTicket: build.mutation<
      ValidateTicketResult,
      { eventId: string; ticketCode: string }
    >({
      query: ({ eventId, ticketCode }) => ({
        url: EVENT_ENDPOINTS.validateTicket(eventId),
        method: 'POST',
        body: { ticketCode },
      }),
      invalidatesTags: (_result, _error, { eventId }) => [
        { type: 'EventMetrics', id: eventId },
      ],
    }),

    getMyTickets: build.query<EventTicket[], void>({
      query: () => ({ url: EVENT_ENDPOINTS.myTickets }),
      providesTags: [{ type: 'EventTicket', id: 'MY_TICKETS' }],
    }),

    getEventMetrics: build.query<EventMetrics, string>({
      query: (id) => ({ url: EVENT_ENDPOINTS.metrics(id) }),
      providesTags: (_result, _error, id) => [{ type: 'EventMetrics', id }],
    }),
  }),
})

export const {
  useGetEventsQuery,
  useGetEventQuery,
  useListPublicEventsQuery,
  useGetPublicEventQuery,
  useCreateEventMutation,
  useUpdateEventMutation,
  useDeleteEventMutation,
  useAttendEventMutation,
  useLeaveEventMutation,
  useBookTicketMutation,
  useValidateTicketMutation,
  useGetMyTicketsQuery,
  useGetEventMetricsQuery,
} = eventsApiSlice
