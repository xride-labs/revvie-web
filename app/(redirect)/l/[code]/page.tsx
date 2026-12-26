import type { Metadata } from 'next'

import { ShareRedirect } from '@/components/share/share-redirect'
import { getApkManifest } from '@/lib/apk-manifest.server'
import { shareMetadata } from '../../_lib/metadata'

interface PageProps {
  params: Promise<{ code: string }>
}

/**
 * Saved-list share links (mobile `SavedListShareModal`: https://…/l/<shareCode>). The web had
 * no route for them, so they 404ed. Saved lists have no public endpoint: generic copy only.
 */
const TITLE = 'A saved list of places on Revvie'
const DESCRIPTION =
  'Someone shared a list of riding spots with you. Open it in the Revvie app to see the places.'

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { code } = await params
  return shareMetadata({
    title: TITLE,
    description: DESCRIPTION,
    path: `/l/${encodeURIComponent(code)}`,
  })
}

export default async function SavedListSharePage({ params }: PageProps) {
  const { code } = await params
  const manifest = await getApkManifest()
  return (
    <ShareRedirect
      kind="list"
      id={code}
      manifest={manifest}
      eyebrow="Saved list"
      title={TITLE}
      description={DESCRIPTION}
    />
  )
}
