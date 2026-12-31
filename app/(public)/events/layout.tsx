import type { Metadata } from 'next'

const DESCRIPTION =
  'Meetups, track days, rallies and workshops hosted by riders and clubs on Revvie.'

/** The event pages are client views, so their tab titles are set by these layouts. */
export const metadata: Metadata = {
  title: { default: 'Events', template: '%s · Revvie' },
  description: DESCRIPTION,
  openGraph: {
    title: 'Events · Revvie',
    description: DESCRIPTION,
    type: 'website',
    siteName: 'Revvie',
  },
}

export default function EventsLayout({ children }: { children: React.ReactNode }) {
  return children
}
