import { z } from 'zod'

/**
 * Shapes transcribed from `notification.routes.ts` and the Prisma `Notification` model
 * (backend origin/main @ 729edd9). `type` is the `NotificationType` enum; kept as a string so a
 * new backend type never breaks the list.
 */
export const notificationSchema = z
  .object({
    id: z.string(),
    type: z.string(),
    title: z.string(),
    message: z.string().nullable().default(null),
    relatedType: z.string().nullable().default(null),
    relatedId: z.string().nullable().default(null),
    isRead: z.boolean().default(false),
    readAt: z.string().nullable().default(null),
    createdAt: z.string(),
  })
  .loose()

export const notificationPaginationSchema = z.object({
  page: z.number().int(),
  limit: z.number().int(),
  total: z.number().int(),
  totalPages: z.number().int(),
})

export const notificationListSchema = z.object({
  items: z.array(notificationSchema),
  pagination: notificationPaginationSchema,
})

export const unreadCountSchema = z.object({
  unread: z.number().int().nonnegative(),
})

export interface NotificationListParams {
  page?: number
  limit?: number
  unreadOnly?: boolean
}

export type AppNotification = z.infer<typeof notificationSchema>
export type NotificationList = z.infer<typeof notificationListSchema>
export type UnreadCount = z.infer<typeof unreadCountSchema>
