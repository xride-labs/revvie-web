import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

export const metadata: Metadata = {
  title: 'Event',
  robots: { index: false, follow: false },
}

/** `/e/:id` is the short link the app shares for an event. The event page does the rest. */
export default async function EventShortLink({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  redirect(`/events/${encodeURIComponent(id)}`)
}
