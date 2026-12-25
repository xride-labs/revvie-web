import { notificationsApi } from '@/core/store/api/services'

import { NOTIFICATION_ENDPOINTS } from './endpoints'
import {
  notificationListSchema,
  unreadCountSchema,
  type AppNotification,
  type NotificationList,
  type NotificationListParams,
  type UnreadCount,
} from './schemas'

export const NOTIFICATION_PAGE_SIZE = 20

/** After a successful change, refetch the list and count; a failure is already rolled back. */
const resyncOnSuccess = (_result: unknown, error: unknown) =>
  error
    ? []
    : [
        { type: 'NotificationCount' as const, id: 'ME' },
        { type: 'NotificationList' as const, id: 'ALL' },
      ]

/**
 * Notification center + header bell (G-R3). Read/delete mutations patch every cached page and
 * the unread count optimistically, then re-sync from the server (the list is filtered and
 * paged server-side, so a refetch is the only exact answer after a change).
 */
export const notificationsApiSlice = notificationsApi.injectEndpoints({
  endpoints: (build) => ({
    getNotificationList: build.query<NotificationList, NotificationListParams | void>({
      query: (params) => ({
        url: NOTIFICATION_ENDPOINTS.list,
        params: {
          page: params?.page ?? 1,
          limit: params?.limit ?? NOTIFICATION_PAGE_SIZE,
          ...(params?.unreadOnly ? { unreadOnly: 'true' } : {}),
        },
      }),
      transformResponse: (raw: unknown) => notificationListSchema.parse(raw),
      providesTags: [{ type: 'NotificationList', id: 'ALL' }],
    }),

    getNotificationUnreadCount: build.query<UnreadCount, void>({
      query: () => ({ url: NOTIFICATION_ENDPOINTS.unreadCount }),
      transformResponse: (raw: unknown) => unreadCountSchema.parse(raw),
      providesTags: [{ type: 'NotificationCount', id: 'ME' }],
    }),

    markNotificationRead: build.mutation<void, string>({
      query: (id) => ({ url: NOTIFICATION_ENDPOINTS.read(id), method: 'PATCH' }),
      async onQueryStarted(id, { dispatch, getState, queryFulfilled }) {
        // Read before patching: the patch below flips the cached item to read.
        const wasUnread = isUnreadInCache(getState, id)
        const patches = patchEveryList(dispatch, getState, (draft) => {
          const item = draft.items.find((n) => n.id === id)
          if (item && !item.isRead) {
            item.isRead = true
            item.readAt = new Date().toISOString()
          }
        })
        const countPatch = wasUnread ? patchCount(dispatch, -1) : undefined
        try {
          await queryFulfilled
        } catch {
          patches.forEach((p) => p.undo())
          countPatch?.undo()
        }
      },
      invalidatesTags: resyncOnSuccess,
    }),

    markAllNotificationsRead: build.mutation<{ updated: number }, void>({
      query: () => ({ url: NOTIFICATION_ENDPOINTS.readAll, method: 'PATCH' }),
      async onQueryStarted(_arg, { dispatch, getState, queryFulfilled }) {
        const now = new Date().toISOString()
        const patches = patchEveryList(dispatch, getState, (draft) => {
          for (const item of draft.items) {
            if (!item.isRead) {
              item.isRead = true
              item.readAt = now
            }
          }
        })
        const countPatch = dispatch(
          notificationsApiSlice.util.updateQueryData(
            'getNotificationUnreadCount',
            undefined,
            (draft) => {
              draft.unread = 0
            },
          ),
        )
        try {
          await queryFulfilled
        } catch {
          patches.forEach((p) => p.undo())
          countPatch.undo()
        }
      },
      invalidatesTags: resyncOnSuccess,
    }),

    deleteNotification: build.mutation<void, string>({
      query: (id) => ({ url: NOTIFICATION_ENDPOINTS.item(id), method: 'DELETE' }),
      async onQueryStarted(id, { dispatch, getState, queryFulfilled }) {
        const wasUnread = isUnreadInCache(getState, id)
        const patches = patchEveryList(dispatch, getState, (draft) => {
          const before = draft.items.length
          draft.items = draft.items.filter((n) => n.id !== id)
          if (draft.items.length < before) {
            draft.pagination.total = Math.max(0, draft.pagination.total - 1)
          }
        })
        const countPatch = wasUnread ? patchCount(dispatch, -1) : undefined
        try {
          await queryFulfilled
        } catch {
          patches.forEach((p) => p.undo())
          countPatch?.undo()
        }
      },
      invalidatesTags: resyncOnSuccess,
    }),

    clearNotifications: build.mutation<void, void>({
      query: () => ({ url: NOTIFICATION_ENDPOINTS.list, method: 'DELETE' }),
      invalidatesTags: resyncOnSuccess,
    }),
  }),
})

type Dispatch = (action: unknown) => unknown
type PatchResult = { undo: () => void }
type GetState = () => unknown

function cachedListArgs(getState: GetState): (NotificationListParams | void)[] {
  return notificationsApiSlice.util
    .selectInvalidatedBy(getState() as never, [{ type: 'NotificationList', id: 'ALL' }])
    .filter((entry) => entry.endpointName === 'getNotificationList')
    .map((entry) => entry.originalArgs as NotificationListParams | void)
}

function patchEveryList(
  dispatch: Dispatch,
  getState: GetState,
  recipe: (draft: NotificationList) => void,
): PatchResult[] {
  return cachedListArgs(getState).map(
    (args) =>
      dispatch(
        notificationsApiSlice.util.updateQueryData('getNotificationList', args, recipe),
      ) as PatchResult,
  )
}

function patchCount(dispatch: Dispatch, delta: number): PatchResult {
  return dispatch(
    notificationsApiSlice.util.updateQueryData(
      'getNotificationUnreadCount',
      undefined,
      (draft) => {
        draft.unread = Math.max(0, draft.unread + delta)
      },
    ),
  ) as PatchResult
}

function isUnreadInCache(getState: GetState, id: string): boolean {
  for (const args of cachedListArgs(getState)) {
    const { data } = notificationsApiSlice.endpoints.getNotificationList.select(args)(
      getState() as never,
    )
    const hit: AppNotification | undefined = data?.items.find((n) => n.id === id)
    if (hit) return !hit.isRead
  }
  return false
}

export const {
  useGetNotificationListQuery,
  useGetNotificationUnreadCountQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
  useDeleteNotificationMutation,
  useClearNotificationsMutation,
} = notificationsApiSlice
