import type { Metadata } from 'next'

import { ShareRedirect } from '@/components/share/share-redirect'
import { getApkManifest } from '@/lib/apk-manifest.server'
import { plural } from '../../_lib/format'
import { shareMetadata } from '../../_lib/metadata'
import { getClubPreview } from '../../_lib/previews'

interface PageProps {
  params: Promise<{ id: string }>
}

const FALLBACK_DESCRIPTION =
  'Someone shared a riding club with you. Open it in the Revvie app to see members and upcoming rides, and ask to join.'

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params
  const club = await getClubPreview(id)
  return shareMetadata({
    title: club ? `${club.name} · Revvie club` : 'A riding club on Revvie',
    description: club
      ? [plural(club.memberCount, 'member'), club.location, club.description]
          .filter(Boolean)
          .join(' · ')
      : FALLBACK_DESCRIPTION,
    path: `/c/${encodeURIComponent(id)}`,
    image: club?.image,
  })
}

export default async function ClubSharePage({ params }: PageProps) {
  const { id } = await params
  const [club, manifest] = await Promise.all([getClubPreview(id), getApkManifest()])
  return (
    <ShareRedirect
      kind="club"
      id={id}
      manifest={manifest}
      eyebrow="Club shared on Revvie"
      title={club?.name ?? 'A riding club on Revvie'}
      description={club?.description ?? FALLBACK_DESCRIPTION}
      imageUrl={club?.image}
      imageAlt={club ? `${club.name} club photo` : undefined}
      facts={
        club
          ? [
              { label: 'Members', value: club.memberCount.toLocaleString('en-IN') },
              { label: 'Based in', value: club.location },
            ]
          : undefined
      }
    />
  )
}
