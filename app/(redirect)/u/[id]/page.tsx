import type { Metadata } from 'next'

import { ShareRedirect } from '@/components/share/share-redirect'
import { getApkManifest } from '@/lib/apk-manifest.server'
import { shareMetadata } from '../../_lib/metadata'

interface PageProps {
  params: Promise<{ id: string }>
}

/**
 * Rider profiles have no public endpoint (`GET /users/:id/public` needs a session and respects
 * the rider's privacy settings), so this page never shows profile data.
 */
const TITLE = 'A rider shared their Revvie profile'
const DESCRIPTION = 'Open it in the Revvie app to see their rides and bikes, and connect.'

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params
  return shareMetadata({
    title: TITLE,
    description: DESCRIPTION,
    path: `/u/${encodeURIComponent(id)}`,
    type: 'profile',
  })
}

export default async function ProfileSharePage({ params }: PageProps) {
  const { id } = await params
  const manifest = await getApkManifest()
  return (
    <ShareRedirect
      kind="profile"
      id={id}
      manifest={manifest}
      eyebrow="Rider profile"
      title={TITLE}
      description={DESCRIPTION}
    />
  )
}
