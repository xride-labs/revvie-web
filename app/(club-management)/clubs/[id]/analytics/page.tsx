import type { Metadata } from 'next'

import { ClubAnalyticsView } from './_components/analytics-view'

export const metadata: Metadata = { title: 'Club analytics' }

interface PageProps {
  params: Promise<{ id: string }>
}

/**
 * `/clubs/[id]/analytics`. The report is read on the client so the period switch
 * (7d/30d/90d/1y/all) re-queries `GET /clubs/:id/analytics?period=`. The old server
 * fetch parsed a stale contract and computed "analytics" from the first page of rides.
 */
export default async function ClubAnalyticsPage({ params }: PageProps) {
  const { id } = await params
  return <ClubAnalyticsView key={id} clubId={id} />
}
