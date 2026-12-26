'use client'

import Link from 'next/link'
import { ArrowSquareOutIcon } from '@phosphor-icons/react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { KeyValueList } from '@/components/patterns'
import type { AdminRideRow } from '@/features/admin/api/moderation'

import { AdminDetailSheet } from '../../_components/admin-detail-sheet'
import {
  RIDE_STATUS,
  canCancelRide,
  formatCount,
  formatDate,
  formatDateTime,
  formatDuration,
  humanize,
  statusStyle,
} from '../../_lib/moderation'
import { useConsumerHref } from '@/components/admin/admin-viewer'

/**
 * Ride record from the list row. Live tracking is not offered: the backend has no admin
 * live-location endpoint (`/location/ride/:id` answers participants only).
 */
export function RideDetailSheet({
  ride,
  onOpenChange,
  onToggleFeatured,
  onCancel,
  busy,
}: {
  ride: AdminRideRow | null
  onOpenChange: (open: boolean) => void
  onToggleFeatured: (ride: AdminRideRow) => void
  onCancel: (ride: AdminRideRow) => void
  busy: boolean
}) {
  const toConsumer = useConsumerHref()
  if (!ride) return <AdminDetailSheet open={false} onOpenChange={onOpenChange} title="" />
  const status = statusStyle(RIDE_STATUS, ride.status)
  return (
    <AdminDetailSheet
      open
      onOpenChange={onOpenChange}
      title={ride.title}
      description={`Organised by ${ride.creator?.name || 'an unknown rider'}`}
      badges={
        <>
          <Badge tone={status.tone} size="sm">
            {status.label}
          </Badge>
          {ride.isFeatured && (
            <Badge tone="neutral" appearance="outline" size="sm">
              Featured
            </Badge>
          )}
        </>
      }
      footer={
        <>
          <Button variant="secondary" asChild>
            <Link href={toConsumer(`/rides/${ride.id}`)}>
              <ArrowSquareOutIcon size={18} aria-hidden />
              Open ride page
            </Link>
          </Button>
          <Button
            variant="secondary"
            onClick={() => onToggleFeatured(ride)}
            disabled={busy}
          >
            {ride.isFeatured ? 'Stop featuring' : 'Feature'}
          </Button>
          {canCancelRide(ride.status) && (
            <Button
              variant="destructive-soft"
              onClick={() => onCancel(ride)}
              disabled={busy}
            >
              Cancel ride
            </Button>
          )}
        </>
      }
    >
      {ride.description && (
        <p className="whitespace-pre-line type-body-dense text-text-secondary">
          {ride.description}
        </p>
      )}
      <KeyValueList
        columns={2}
        items={[
          { label: 'Start', value: ride.startLocation || null },
          { label: 'Destination', value: ride.endLocation },
          { label: 'Scheduled', value: formatDateTime(ride.scheduledAt) },
          {
            label: 'Distance',
            value:
              ride.distance !== null && ride.distance !== undefined
                ? `${formatCount(ride.distance)} km`
                : null,
          },
          { label: 'Planned duration', value: formatDuration(ride.duration) },
          { label: 'Riders', value: formatCount(ride._count?.participants) },
          { label: 'Pace', value: ride.pace ? humanize(ride.pace) : null },
          {
            label: 'Experience',
            value: ride.experienceLevel ? humanize(ride.experienceLevel) : null,
          },
          { label: 'Created', value: formatDate(ride.createdAt) },
          { label: 'Ride ID', value: ride.id, copyable: ride.id, mono: true },
        ]}
      />
    </AdminDetailSheet>
  )
}
