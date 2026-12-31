'use client'

import * as React from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { ArrowSquareOutIcon, CalendarPlusIcon } from '@phosphor-icons/react'

import {
  ErrorState,
  KeyValueList,
  PageHeader,
  SectionHeader,
  ShareButton,
} from '@/components/patterns'
import { Alert, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton, SkeletonText } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/sonner'
import { useGetEventQuery, useGetPublicEventQuery } from '@/features/events/api'
import { eventCategoryLabel } from '@/features/events/event-draft'
import type { EventItem } from '@/features/events/schemas'
import { formatLongDate, formatTime } from '@/features/rides/format'
import { downloadText } from '@/features/trip-links/download'
import { buildIcsEvent, slugifyFileName } from '@/features/trip-links/ics'
import { googleMapsPlaceUrl } from '@/features/trip-links/maps'
import { useAuth } from '@/lib/use-auth'

import { BookingPanel } from './_components/booking-panel'

export default function EventDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { isAuthenticated, isPending: authPending } = useAuth()

  // Signed in: full detail (your passes, host flag). Signed out: PUBLIC events only (the
  // public route 404s for anything else).
  const authed = useGetEventQuery(id, { skip: authPending || !isAuthenticated })
  const anon = useGetPublicEventQuery(id, { skip: authPending || isAuthenticated })
  const q = isAuthenticated ? authed : anon
  const event = q.data

  if (authPending || q.isLoading) {
    return (
      <Shell>
        <Skeleton className="mb-6 aspect-[21/9] w-full rounded-lg" />
        <Skeleton className="mb-3 h-9 w-2/3 rounded-[8px]" />
        <SkeletonText lines={4} />
      </Shell>
    )
  }

  if (q.isError || !event) {
    const notFound = (q.error as { status?: number } | undefined)?.status === 404
    return (
      <Shell>
        <ErrorState
          variant="screen"
          what={notFound ? 'find this event' : 'load this event'}
          description={
            notFound
              ? isAuthenticated
                ? 'It may have been removed, or the link is wrong.'
                : 'It may be private, removed, or the link is wrong. Signing in can help if it is a club event.'
              : undefined
          }
          error={q.error}
          onRetry={notFound ? undefined : q.refetch}
          retrying={q.isFetching}
          actions={
            <>
              <Button asChild variant="secondary">
                <Link href="/events">All events</Link>
              </Button>
              {notFound && !isAuthenticated && (
                <Button asChild variant="ghost">
                  <Link href={`/login?next=/events/${id}`}>Sign in</Link>
                </Button>
              )}
            </>
          }
        />
      </Shell>
    )
  }

  return <EventDetail event={event} isAuthenticated={isAuthenticated} />
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-[80rem] px-4 py-8 lg:px-6 lg:py-12">
      {children}
    </div>
  )
}

function EventDetail({
  event,
  isAuthenticated,
}: {
  event: EventItem
  isAuthenticated: boolean
}) {
  const host = event.club?.name ?? event.creator?.name ?? null
  const cancelled = event.status === 'CANCELLED'
  const mapsUrl = googleMapsPlaceUrl({
    lat: event.latitude,
    lng: event.longitude,
    label: event.location,
  })

  const addToCalendar = () => {
    const ics = buildIcsEvent({
      uid: `event-${event.id}@revvie.xride-labs.in`,
      title: event.title,
      start: new Date(event.scheduledAt),
      end: event.endedAt ? new Date(event.endedAt) : null,
      location: event.location,
      description: event.description,
      url: `${window.location.origin}/events/${event.id}`,
    })
    downloadText(
      ics,
      `${slugifyFileName(event.title, 'revvie-event')}.ics`,
      'text/calendar',
    )
    toast.success('Calendar file downloaded')
  }

  return (
    <Shell>
      <Link
        href="/events"
        className="-ml-1 mb-4 inline-flex min-h-11 items-center rounded-sm px-1 font-display text-sm font-semibold text-text-secondary hover:text-text-primary"
      >
        All events
      </Link>

      {event.bannerImage && (
        <img
          src={event.bannerImage}
          alt=""
          className="mb-6 aspect-[21/9] w-full rounded-lg bg-elevated object-cover"
        />
      )}

      <PageHeader
        eyebrow={eventCategoryLabel(event.category)}
        title={event.title}
        description={host ? `Hosted by ${host}` : undefined}
        actions={
          <>
            {event.isHost && (
              <Button asChild size="sm">
                <Link href={`/events/${event.id}/manage`}>Manage event</Link>
              </Button>
            )}
            <ShareButton url={`/events/${event.id}`} title={event.title} label="Share" />
            {!cancelled && (
              <Button variant="secondary" size="sm" onClick={addToCalendar}>
                <CalendarPlusIcon aria-hidden />
                Add to calendar
              </Button>
            )}
          </>
        }
      />

      {cancelled && (
        <Alert variant="warning" className="mb-6">
          <AlertTitle>This event was cancelled</AlertTitle>
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Card className="pt-1">
            <KeyValueList
              columns={2}
              items={[
                { label: 'Date', value: formatLongDate(event.scheduledAt) },
                {
                  label: 'Time',
                  value: event.endedAt
                    ? `${formatTime(event.scheduledAt)} to ${formatTime(event.endedAt)}`
                    : formatTime(event.scheduledAt),
                },
                {
                  label: 'Venue',
                  value: event.location ? (
                    <span className="flex flex-col">
                      <span>{event.location}</span>
                      {mapsUrl && (
                        <a
                          href={mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-11 w-fit items-center gap-1 font-display text-sm font-semibold text-brand-primary-text underline-offset-4 hover:underline"
                        >
                          Open in Google Maps
                          <ArrowSquareOutIcon className="size-4" aria-hidden />
                          <span className="sr-only">(opens in a new tab)</span>
                        </a>
                      )}
                    </span>
                  ) : null,
                },
                { label: 'Going', value: `${event.participantCount}` },
              ]}
            />
          </Card>

          <section aria-labelledby="event-about">
            <SectionHeader id="event-about" title="About" />
            <Card>
              {event.description?.trim() ? (
                <p className="type-body whitespace-pre-line break-words text-text-secondary">
                  {event.description}
                </p>
              ) : (
                <p className="type-body-dense text-text-muted">
                  The host has not added a description.
                </p>
              )}
              {event.ticketUrl && (
                <a
                  href={event.ticketUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 w-fit items-center gap-1 font-display text-sm font-semibold text-brand-primary-text underline-offset-4 hover:underline"
                >
                  More from the host
                  <ArrowSquareOutIcon className="size-4" aria-hidden />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              )}
            </Card>
          </section>
        </div>

        <BookingPanel event={event} isAuthenticated={isAuthenticated} />
      </div>
    </Shell>
  )
}
