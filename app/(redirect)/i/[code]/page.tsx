import type { Metadata } from 'next'

import { ShareRedirect } from '@/components/share/share-redirect'
import { getApkManifest } from '@/lib/apk-manifest.server'
import { displayableInviteCode } from '../../_lib/format'
import { shareMetadata } from '../../_lib/metadata'

interface PageProps {
  params: Promise<{ code: string }>
}

/**
 * Invite links carry the inviter's username (mobile `inviteMessage`). There is no public
 * endpoint to look the inviter up, so only the username itself is shown, and only when it
 * looks like one.
 */
function inviteTitle(code: string): string {
  const username = displayableInviteCode(code)
  return username ? `@${username} invited you to Revvie` : "You're invited to Revvie"
}

const DESCRIPTION =
  'Revvie is the app for motorcycle riders: group rides with live tracking, clubs, events and a rider marketplace. Android, closed beta.'

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { code } = await params
  return shareMetadata({
    title: inviteTitle(code),
    description: DESCRIPTION,
    path: `/i/${encodeURIComponent(code)}`,
  })
}

export default async function InviteSharePage({ params }: PageProps) {
  const { code } = await params
  const manifest = await getApkManifest()
  return (
    <ShareRedirect
      kind="invite"
      id={code}
      manifest={manifest}
      eyebrow="Invite"
      title={inviteTitle(code)}
      description={DESCRIPTION}
    />
  )
}
