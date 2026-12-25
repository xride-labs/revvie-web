/**
 * In-app notifications (`backend/src/routes/notification/notification.routes.ts`, every route
 * behind requireAuth). Device-token routes (`/devices/*`) are mobile-only and not wrapped here.
 */
export const NOTIFICATION_ENDPOINTS = {
  /** GET ?page&limit(<=100)&unreadOnly=true → { items, pagination } ; DELETE clears all. */
  list: '/notifications',
  /** GET → { unread } */
  unreadCount: '/notifications/unread-count',
  /** PATCH → { updated } */
  readAll: '/notifications/read-all',
  /** PATCH → { id } */
  read: (id: string) => `/notifications/${encodeURIComponent(id)}/read`,
  /** DELETE (owner-scoped deleteMany) */
  item: (id: string) => `/notifications/${encodeURIComponent(id)}`,
} as const
