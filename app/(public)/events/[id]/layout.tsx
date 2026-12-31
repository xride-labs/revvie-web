import type { Metadata } from 'next'

import { getPublicEventPreview } from '@/features/events/server'
import { formatEventWhen } from '@/features/landing/format'

/** Tab title and the preview a shared `/e/:id` or `/events/:id` link unfurls with. */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const event = await getPublicEventPreview(id)
  if (!event) return { title: 'Event' }

  const description = [formatEventWhen(event.scheduledAt), event.location]
    .filter(Boolean)
    .join(' · ')
  const url = `/events/${event.id}`
  const image = event.bannerImage?.startsWith('http') ? event.bannerImage : null

  return {
    title: event.title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: event.title,
      description,
      url,
      type: 'website',
      siteName: 'Revvie',
      ...(image ? { images: [{ url: image }] } : {}),
    },
  }
}

export default function EventLayout({ children }: { children: React.ReactNode }) {
  return children
}
