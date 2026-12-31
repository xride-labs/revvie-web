import 'server-only'

import { z } from 'zod'

import { authorize } from '@/core/auth/session'
import { gateway } from '@/core/http/gateway'
import { EVENT_ENDPOINTS } from './endpoints'

const eventPreviewSchema = z.object({
  id: z.string(),
  title: z.string(),
  scheduledAt: z.string(),
  location: z.string().nullish(),
  bannerImage: z.string().nullish(),
})

/**
 * What a link preview of a public event shows. Null (never throws) for a private, club-only,
 * cancelled or missing event, and when the API is unreachable.
 */
export async function getPublicEventPreview(eventId: string) {
  try {
    return await gateway.get({
      path: EVENT_ENDPOINTS.publicDetail(encodeURIComponent(eventId)),
      schema: eventPreviewSchema,
      cache: 'force-cache',
      next: { revalidate: 60 },
    })
  } catch {
    return null
  }
}

export async function getEvents(params?: Record<string, string | number | boolean | undefined>) {
  const { cookie } = await authorize()

  return gateway.get({
    path: EVENT_ENDPOINTS.list,
    query: params,
    cookie,
  })
}

export async function getEvent(eventId: string) {
  const { cookie } = await authorize()

  return gateway.get({
    path: EVENT_ENDPOINTS.detail(eventId),
    cookie,
  })
}
