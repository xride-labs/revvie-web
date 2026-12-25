'use client'

import Link from 'next/link'
import { CaretRightIcon } from '@phosphor-icons/react'

import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import type { RideStatus } from '@/entities/ride/model'
import { RIDE_STATUS_META, formatKm, formatShortDate, formatTime } from '@/features/rides/format'

/**
 * One ride in a list: the whole row is the link (01 §4.3 "pressable": no nested View button).
 * Metadata is plain text separated by " · ", one status badge.
 */
export function RideRow({
  id,
  title,
  status,
  scheduledAt,
  startLocation,
  riders,
  distanceKm,
  organiser,
}: {
  id: string
  title: string
  status: RideStatus
  scheduledAt: string | null
  startLocation: string
  riders?: number | null
  distanceKm?: number | null
  organiser?: string | null
}) {
  const meta = RIDE_STATUS_META[status]
  const km = formatKm(distanceKm)
  const details = [
    scheduledAt ? `${formatShortDate(scheduledAt)} · ${formatTime(scheduledAt)}` : 'No date set',
    startLocation,
    organiser ? `by ${organiser}` : null,
  ].filter(Boolean)
  const numbers = [
    typeof riders === 'number' ? `${riders} ${riders === 1 ? 'rider' : 'riders'}` : null,
    km ? `${km} km` : null,
  ].filter(Boolean)

  return (
    <li>
      <Link
        href={`/rides/${id}`}
        className="group flex min-h-16 items-center gap-4 px-4 py-3 transition-colors hover:bg-elevated focus-visible:bg-elevated focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-primary"
      >
        <div className="min-w-0 flex-1">
          <p className="type-title-sm truncate text-text-primary">{title}</p>
          <p className="type-caption mt-0.5 truncate text-text-secondary">{details.join(' · ')}</p>
          {numbers.length > 0 && (
            <p className="type-caption mt-0.5 tabular-nums text-text-muted sm:hidden">
              {numbers.join(' · ')}
            </p>
          )}
        </div>
        {numbers.length > 0 && (
          <p className="hidden shrink-0 type-caption tabular-nums text-text-secondary sm:block">
            {numbers.join(' · ')}
          </p>
        )}
        <Badge tone={meta.tone} size="sm" className="shrink-0">
          {meta.label}
        </Badge>
        <CaretRightIcon
          aria-hidden
          className="size-4 shrink-0 text-text-muted transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
        />
      </Link>
    </li>
  )
}

export function RideRowSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <ul aria-hidden className="divide-y divide-hairline">
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className="flex min-h-16 items-center gap-4 px-4 py-3">
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-48 rounded-[8px]" />
            <Skeleton className="h-3 w-64 max-w-full rounded-[6px]" />
          </div>
          <Skeleton className="h-6 w-20 rounded-full" />
        </li>
      ))}
    </ul>
  )
}
