import type { Metadata } from 'next'

import { ClubManage } from './_components/club-manage'
import { MANAGE_TABS, type ManageTab } from './_components/tabs'

export const metadata: Metadata = { title: 'Manage club' }

interface PageProps {
  params: Promise<{ id: string }>
  searchParams: Promise<{ tab?: string | string[] }>
}

/**
 * `/clubs/[id]/manage` (`?tab=requests|members|roles|groups|join|settings|moderation|danger`
 * opens a section). Access is decided on the client from the club's viewer permissions;
 * every action is re-checked by the backend.
 */
export default async function ClubManagePage({ params, searchParams }: PageProps) {
  const [{ id }, query] = await Promise.all([params, searchParams])
  const requested = Array.isArray(query.tab) ? query.tab[0] : query.tab
  const initialTab = (MANAGE_TABS as readonly string[]).includes(requested ?? '')
    ? (requested as ManageTab)
    : null

  return <ClubManage key={id} clubId={id} initialTab={initialTab} />
}
