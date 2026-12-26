'use client'

import { ArrowSquareOutIcon } from '@phosphor-icons/react'

import { KeyValueList, SectionHeader, type KeyValueItem } from '@/components/patterns'
import { Card } from '@/components/ui/card'
import {
  formatDurationMinutes,
  formatKm,
  formatLongDate,
  formatTime,
} from '@/features/rides/format'
import type { RideDetailWithCrew } from '@/features/rides/schemas'
import {
  googleMapsDirectionsUrl,
  googleMapsPlaceUrl,
  parseRideWaypoints,
} from '@/features/trip-links/maps'

const PRIVACY_LABEL: Record<string, string> = {
  PUBLIC: 'Anyone on Revvie',
  FRIENDS_ONLY: 'Friends only',
  INCOGNITO: 'Hidden from discovery',
}

function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-11 items-center gap-1 font-display text-sm font-semibold text-brand-primary-text underline-offset-4 hover:underline"
    >
      {children}
      <ArrowSquareOutIcon className="size-4" aria-hidden />
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  )
}

/** Where, when and how: every value comes from the ride record; unknown values show "—". */
export function RideFacts({ ride }: { ride: RideDetailWithCrew }) {
  const start = { lat: ride.startLat ?? ride.latitude, lng: ride.startLng ?? ride.longitude, label: ride.startLocation }
  const end =
    ride.endLocation || ride.endLat != null
      ? { lat: ride.endLat, lng: ride.endLng, label: ride.endLocation }
      : null
  const stops = parseRideWaypoints(ride.waypoints)
  const directions = googleMapsDirectionsUrl(start, end, stops)
  const startPin = googleMapsPlaceUrl(start)
  const privacy = (ride as { privacyLevel?: string }).privacyLevel

  const items: KeyValueItem[] = [
    { label: 'Date', value: ride.scheduledAt ? formatLongDate(ride.scheduledAt) : null },
    { label: 'Meeting time', value: ride.scheduledAt ? formatTime(ride.scheduledAt) : null },
    {
      label: 'Meeting point',
      value: (
        <span className="flex flex-col">
          <span>{ride.startLocation}</span>
          {startPin && <ExternalLink href={startPin}>Open in Google Maps</ExternalLink>}
        </span>
      ),
    },
    { label: 'Destination', value: ride.endLocation },
    ...(stops.length
      ? [
          {
            label: stops.length === 1 ? 'Stop' : `Stops (${stops.length})`,
            value: (
              <ol className="list-inside list-decimal">
                {stops.map((s, i) => (
                  <li key={i}>{s.label ?? `${s.lat?.toFixed(4)}, ${s.lng?.toFixed(4)}`}</li>
                ))}
              </ol>
            ),
          },
        ]
      : []),
    {
      label: 'Planned distance',
      value: formatKm(ride.distance) ? `${formatKm(ride.distance)} km` : null,
    },
    { label: 'Planned duration', value: formatDurationMinutes(ride.duration) },
    { label: 'Experience', value: ride.experienceLevel },
    { label: 'Pace', value: ride.pace },
    { label: 'Who can see it', value: privacy ? (PRIVACY_LABEL[privacy] ?? privacy) : null },
  ]

  return (
    <section aria-labelledby="ride-facts">
      <SectionHeader
        id="ride-facts"
        title="Ride details"
        action={
          directions && end ? (
            <ExternalLink href={directions}>Directions</ExternalLink>
          ) : undefined
        }
      />
      <Card className="pt-1">
        <KeyValueList items={items} columns={2} />
      </Card>
    </section>
  )
}
