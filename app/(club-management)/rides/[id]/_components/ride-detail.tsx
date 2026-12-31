'use client'

import * as React from 'react'
import Link from 'next/link'

import { ErrorState, PageHeader, SectionHeader } from '@/components/patterns'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton, SkeletonText } from '@/components/ui/skeleton'
import { useGetRideQuery } from '@/features/rides/api'
import { RIDE_STATUS_META, formatLongDate, formatTime } from '@/features/rides/format'
import type { RideDetailWithCrew } from '@/features/rides/schemas'
import { useAuth } from '@/lib/use-auth'

import { RideActions } from './ride-actions'
import { RideCrew } from './ride-crew'
import { RideFacts } from './ride-facts'
import { RideGallery } from './ride-gallery'
import { RideSummaryPanel } from './ride-summary-panel'

export function RideDetail({ rideId }: { rideId: string }) {
  const { user } = useAuth()
  const { data, isLoading, isFetching, isError, error, refetch } = useGetRideQuery(rideId, {
    skip: !rideId,
  })
  // Deleting refetches this ride before the list page arrives: keep it on screen until then
  // rather than flashing "Couldn't find this ride" at the person who just deleted it.
  const [deleted, setDeleted] = React.useState(false)

  if (isLoading) return <RideDetailSkeleton />

  if (!data || (isError && !deleted)) {
    // A link with a cut-off or mistyped id is refused as a bad parameter (400), which to the
    // reader is the same thing: there is no such ride.
    const httpStatus = (error as { status?: number } | undefined)?.status
    const notFound = httpStatus === 404 || httpStatus === 400
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <ErrorState
          variant="screen"
          what={notFound ? 'find this ride' : 'load this ride'}
          description={
            notFound
              ? 'It may have been deleted, or the link is wrong.'
              : undefined
          }
          error={error}
          onRetry={notFound ? undefined : refetch}
          retrying={isFetching}
          actions={
            <Button asChild variant="secondary">
              <Link href="/rides">Back to rides</Link>
            </Button>
          }
        />
      </div>
    )
  }

  // GET /rides/:id also carries `leadUserId` and per-participant `role` (see schemas.ts).
  const ride = data.ride as RideDetailWithCrew
  const viewerId = user?.id ?? null
  const isOrganiser = !!viewerId && ride.creatorId === viewerId
  const status = RIDE_STATUS_META[ride.status]

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        back={{ href: '/rides', label: 'Rides' }}
        title={ride.title}
        description={
          <>
            {ride.scheduledAt
              ? `${formatLongDate(ride.scheduledAt)} at ${formatTime(ride.scheduledAt)}`
              : 'No date set'}
            {' · '}
            {isOrganiser ? 'You are organising this ride' : `Organised by ${ride.creator.name}`}
          </>
        }
        actions={
          <RideActions
            ride={ride}
            isOrganiser={isOrganiser}
            participantStatus={data.participantStatus}
            onDeleted={() => setDeleted(true)}
          />
        }
      >
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={status.tone} dot={ride.status === 'IN_PROGRESS'}>
            {status.label}
          </Badge>
          {isOrganiser &&
            data.pendingRequestCount > 0 &&
            ride.status !== 'COMPLETED' &&
            ride.status !== 'CANCELLED' && (
              <Badge tone="warning">
                {data.pendingRequestCount}{' '}
                {data.pendingRequestCount === 1 ? 'request' : 'requests'} to review
              </Badge>
            )}
        </div>
        {/* A turned-down or removed rider gets no join button, so say why. */}
        {!isOrganiser &&
          (ride.status === 'PLANNED' || ride.status === 'IN_PROGRESS') &&
          (data.participantStatus === 'DECLINED' || data.participantStatus === 'CANCELLED') && (
            <p className="type-body-dense text-warning-text">
              {data.participantStatus === 'DECLINED'
                ? 'Your invite or request for this ride was declined.'
                : 'You were removed from this ride.'}{' '}
              Ask the organiser to invite you.
            </p>
          )}
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-6">
          <RideFacts ride={ride} />

          {ride.status === 'COMPLETED' && (
            <RideSummaryPanel
              rideId={ride.id}
              rideTitle={ride.title}
              canView={isOrganiser || data.participantStatus === 'ACCEPTED' || data.participantStatus === 'COMPLETED'}
            />
          )}

          <section aria-labelledby="ride-about">
            <SectionHeader id="ride-about" title="About this ride" />
            <Card>
              {ride.description?.trim() ? (
                <p className="type-body whitespace-pre-line text-text-secondary">
                  {ride.description}
                </p>
              ) : (
                <p className="type-body-dense text-text-muted">
                  {isOrganiser
                    ? 'No description yet. Edit the ride to tell riders what to expect.'
                    : 'The organiser has not added a description.'}
                </p>
              )}
            </Card>
          </section>

          <RideGallery rideId={ride.id} images={ride.images} canUpload={isOrganiser} />
        </div>

        <RideCrew
          ride={ride}
          viewerId={viewerId}
          isOrganiser={isOrganiser}
          pendingRequestCount={data.pendingRequestCount}
        />
      </div>
    </div>
  )
}

function RideDetailSkeleton() {
  return (
    <div
      className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
      aria-busy
      aria-label="Loading ride"
    >
      <Skeleton className="mb-4 h-5 w-24 rounded-[8px]" />
      <Skeleton className="mb-3 h-9 w-2/3 rounded-[8px]" />
      <Skeleton className="mb-8 h-4 w-1/2 rounded-[6px]" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex flex-col gap-6">
          <Card>
            <SkeletonText lines={6} />
          </Card>
          <Card>
            <SkeletonText lines={3} />
          </Card>
        </div>
        <Card>
          <SkeletonText lines={5} />
        </Card>
      </div>
    </div>
  )
}
