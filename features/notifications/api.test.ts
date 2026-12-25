import { beforeEach, describe, expect, it, vi } from 'vitest'

// The RTK transport is axios against /api/gw; replace it so mutations resolve or fail on demand.
const { request, transport } = vi.hoisted(() => {
  const request = vi.fn()
  // Plain wrapper: a vi.fn that throws is reported by vitest as a test error even when the
  // caller catches it, so failures are injected through `transport.fail` instead.
  const transport = { fail: null as null | Record<string, unknown> }
  return { request, transport }
})
vi.mock('axios', () => ({
  default: {
    create: () => ({
      request: (config: unknown) => {
        if (transport.fail) return Promise.reject(transport.fail)
        return request(config)
      },
    }),
  },
}))

import { makeStore } from '@/core/store/make-store'

import { notificationsApiSlice } from './api'
import fixture from './__fixtures__/notifications.json'
import { notificationListSchema } from './schemas'

async function seed() {
  const store = makeStore()
  const list = notificationListSchema.parse(fixture)
  await store.dispatch(
    notificationsApiSlice.util.upsertQueryData(
      'getNotificationList',
      { page: 1, limit: 20, unreadOnly: false },
      list,
    ),
  )
  await store.dispatch(
    notificationsApiSlice.util.upsertQueryData('getNotificationUnreadCount', undefined, {
      unread: 1,
    }),
  )
  return store
}

const listOf = (store: ReturnType<typeof makeStore>) =>
  notificationsApiSlice.endpoints.getNotificationList.select({
    page: 1,
    limit: 20,
    unreadOnly: false,
  })(store.getState()).data
const countOf = (store: ReturnType<typeof makeStore>) =>
  notificationsApiSlice.endpoints.getNotificationUnreadCount.select()(store.getState()).data

describe('notification mutations (optimistic cache)', () => {
  beforeEach(() => {
    request.mockReset()
    transport.fail = null
  })

  it('marks an item read and lowers the count immediately', async () => {
    let resolve: (v: unknown) => void = () => {}
    request.mockImplementation(
      () => new Promise((r) => (resolve = r)),
    )
    const store = await seed()
    const pending = store.dispatch(
      notificationsApiSlice.endpoints.markNotificationRead.initiate('cmn0000000000000000000001'),
    )
    expect(listOf(store)?.items[0].isRead).toBe(true)
    expect(countOf(store)?.unread).toBe(0)
    // Later refetches (tag invalidation) answer with the server's view.
    request.mockResolvedValue({ data: { success: true, data: fixture } })
    resolve({ data: { success: true, data: { id: 'cmn0000000000000000000001' } } })
    await pending
  })

  it('rolls back when the server refuses', async () => {
    const store = await seed()
    transport.fail = { message: 'boom', response: { status: 500, data: {} } }
    const result = await store.dispatch(
      notificationsApiSlice.endpoints.markNotificationRead.initiate('cmn0000000000000000000001'),
    )
    expect('error' in result && result.error).toMatchObject({ status: 500 })
    expect(listOf(store)?.items[0].isRead).toBe(false)
    expect(countOf(store)?.unread).toBe(1)
  })

  it('removes a deleted item and its total', async () => {
    let resolve: (v: unknown) => void = () => {}
    request.mockImplementation(() => new Promise((r) => (resolve = r)))
    const store = await seed()
    const pending = store.dispatch(
      notificationsApiSlice.endpoints.deleteNotification.initiate('cmn0000000000000000000002'),
    )
    expect(listOf(store)?.items.map((n) => n.id)).toEqual(['cmn0000000000000000000001'])
    expect(listOf(store)?.pagination.total).toBe(1)
    // The deleted item was already read: the unread count is untouched.
    expect(countOf(store)?.unread).toBe(1)
    request.mockResolvedValue({ data: { success: true, data: fixture } })
    resolve({ data: { success: true, data: { ok: true } } })
    await pending
  })
})
