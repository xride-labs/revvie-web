import { ClubDetail } from './_components/club-detail'
import { CLUB_DETAIL_TABS, type ClubDetailTab } from './_components/tabs'

interface PageProps {
  params: Promise<{ id: string }>
  searchParams: Promise<{ tab?: string | string[] }>
}

/**
 * `/clubs/[id]` (`?tab=members|rides|events|groups|market|gallery` deep-links a section).
 * Data is read on the client through RTK Query so membership changes refresh in place.
 */
export default async function ClubDetailPage({ params, searchParams }: PageProps) {
  const [{ id }, query] = await Promise.all([params, searchParams])
  const requested = Array.isArray(query.tab) ? query.tab[0] : query.tab
  const initialTab: ClubDetailTab = (CLUB_DETAIL_TABS as readonly string[]).includes(
    requested ?? '',
  )
    ? (requested as ClubDetailTab)
    : 'overview'

  return <ClubDetail key={id} clubId={id} initialTab={initialTab} />
}
