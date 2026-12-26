import type { Metadata } from 'next'

import { ShareRedirect } from '@/components/share/share-redirect'
import { getApkManifest } from '@/lib/apk-manifest.server'
import { formatRideTime, humanizeEnum, plural } from '../../_lib/format'
import { shareMetadata } from '../../_lib/metadata'
import { getRidePreview } from '../../_lib/previews'

interface PageProps {
  params: Promise<{ id: string }>
}

const FALLBACK_DESCRIPTION =
  'Someone shared a group ride with you. Open it in the Revvie app to see the route and join.'

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params
  const ride = await getRidePreview(id)
  const when = formatRideTime(ride?.scheduledAt)
  return shareMetadata({
    title: ride ? `${ride.title} · Revvie ride` : 'A ride on Revvie',
    description: ride
      ? [
          ride.startLocation && `Starts at ${ride.startLocation}`,
          when,
          plural(ride.participantCount, 'rider') + ' going',
        ]
          .filter(Boolean)
          .join(' · ')
      : FALLBACK_DESCRIPTION,
    path: `/r/${encodeURIComponent(id)}`,
    image: ride?.bannerImage,
  })
}

export default async function RideSharePage({ params }: PageProps) {
  const { id } = await params
  const [ride, manifest] = await Promise.all([getRidePreview(id), getApkManifest()])
  return (
    <ShareRedirect
      kind="ride"
      id={id}
      manifest={manifest}
      eyebrow="Ride shared on Revvie"
      title={ride?.title ?? 'A ride on Revvie'}
      description={
        ride
          ? 'Open it in the Revvie app to see the route and join.'
          : FALLBACK_DESCRIPTION
      }
      imageUrl={ride?.bannerImage}
      facts={
        ride
          ? [
              { label: 'Starts at', value: ride.startLocation },
              { label: 'When', value: formatRideTime(ride.scheduledAt) },
              {
                label: 'Riders going',
                value: ride.participantCount.toLocaleString('en-IN'),
              },
              { label: 'Status', value: humanizeEnum(ride.status) },
            ]
          : undefined
      }
    />
  )
}
