import type { Metadata } from 'next'

import { ClubsIndex } from './_components/clubs-index'

export const metadata: Metadata = { title: 'Clubs' }

/**
 * `/clubs`. Lists are fetched on the client through RTK Query so search and paging hit the
 * API (`/clubs/my`, `/clubs/discover`) instead of filtering one preloaded page.
 */
export default function ClubsRoute() {
  return <ClubsIndex />
}
