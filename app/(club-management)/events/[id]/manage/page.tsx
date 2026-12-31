'use client'

import * as React from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import {
  CalendarPlusIcon,
  DotsThreeIcon,
  MapTrifoldIcon,
  PencilSimpleIcon,
  ProhibitIcon,
} from '@phosphor-icons/react'

import {
  ConfirmDialog,
  ErrorState,
  PageHeader,
  ShareButton,
  StatStrip,
} from '@/components/patterns'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { SkeletonText } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/sonner'
import {
  useDeleteEventMutation,
  useGetEventMetricsQuery,
  useGetEventQuery,
} from '@/features/events/api'
import { eventCategoryLabel, eventListingLabel } from '@/features/events/event-draft'
import type { EventItem } from '@/features/events/schemas'
import { formatLongDate, formatTime } from '@/features/rides/format'
import { mutationErrorMessage } from '@/features/rides/errors'
import { downloadText } from '@/features/trip-links/download'
import { buildIcsEvent, slugifyFileName } from '@/features/trip-links/ics'
import { googleMapsPlaceUrl } from '@/features/trip-links/maps'

import { CheckInPanel } from './_components/check-in-panel'
import {
  EventOrdersTable,
  EventTicketsTable,
  EventTiersTable,
} from './_components/event-tables'
import { rupees } from './_lib/money'
import type { MoneyMetrics } from './_lib/money-api'

export default function ManageEventPage() {
  const { id } = useParams<{ id: string }>()
  const eventQuery = useGetEventQuery(id)
  const metricsQuery = useGetEventMetricsQuery(id, { skip: !eventQuery.data?.isHost })
  const event = eventQuery.data

  if (eventQuery.isLoading) {
    return (
      <Shell>
        <PageHeader
          back={{ href: '/events/hosting', label: 'Events' }}
          title="Loading event"
        />
        <Card padding="lg">
          <SkeletonText lines={6} />
        </Card>
      </Shell>
    )
  }

  if (eventQuery.isError || !event) {
    // 400 is how a cut-off or mistyped id comes back: no such event, and retrying cannot help.
    const httpStatus = (eventQuery.error as { status?: number } | undefined)?.status
    const notFound = httpStatus === 404 || httpStatus === 400
    return (
      <Shell>
        <ErrorState
          variant="screen"
          what={notFound ? 'find this event' : 'load this event'}
          description={notFound ? 'It may have been deleted, or the link is wrong.' : undefined}
          error={eventQuery.error}
          onRetry={notFound ? undefined : eventQuery.refetch}
          retrying={eventQuery.isFetching}
          actions={
            <Button asChild variant="secondary">
              <Link href="/events/hosting">Back to events</Link>
            </Button>
          }
        />
      </Shell>
    )
  }

  if (!event.isHost) {
    return (
      <Shell>
        <ErrorState
          variant="screen"
          title="Only the host can manage this event"
          description="Bookings and check-in are visible to the event's host and the club owner."
          actions={
            <Button asChild variant="secondary">
              <Link href={`/events/${event.id}`}>View event</Link>
            </Button>
          }
        />
      </Shell>
    )
  }

  const m: MoneyMetrics | undefined = metricsQuery.data
  const cancelled = event.status === 'CANCELLED'

  return (
    <Shell>
      <PageHeader
        back={{ href: '/events/hosting', label: 'Events' }}
        title={event.title}
        description={[
          `${formatLongDate(event.scheduledAt)} at ${formatTime(event.scheduledAt)}`,
          event.location,
        ]
          .filter(Boolean)
          .join(' · ')}
        actions={<ManageActions event={event} />}
      >
        <div className="flex flex-wrap gap-2">
          {cancelled ? (
            <Badge tone="danger">Cancelled</Badge>
          ) : (
            <Badge tone="info">{eventCategoryLabel(event.category)}</Badge>
          )}
          <Badge tone="neutral" appearance="outline">
            {eventListingLabel(event.visibility)}
          </Badge>
        </div>
      </PageHeader>

      {cancelled && (
        <Alert variant="warning" className="mb-6">
          <AlertTitle>This event is cancelled</AlertTitle>
          <AlertDescription>
            It no longer takes bookings. The bookings below stay for your records.
          </AlertDescription>
        </Alert>
      )}

      {metricsQuery.isError ? (
        <ErrorState
          what="load bookings"
          error={metricsQuery.error}
          onRetry={metricsQuery.refetch}
          retrying={metricsQuery.isFetching}
        />
      ) : (
        <div className="flex flex-col gap-6">
          <StatStrip
            items={[
              { label: 'Passes booked', value: m?.totalTicketsSold, loading: !m },
              {
                label: 'Checked in',
                value: m?.checkedInCount,
                qualifier: m
                  ? `of ${m.totalTicketsSold} ${m.totalTicketsSold === 1 ? 'pass' : 'passes'}`
                  : undefined,
                loading: !m,
              },
              // Riders pay the host at the gate; Revvie takes no fee and pays nothing out.
              cancelled
                ? {
                    label: 'Cash collected',
                    value: m ? rupees(m.cashCollected) : null,
                    qualifier: 'Revvie does not refund it',
                    loading: !m,
                  }
                : {
                    label: 'Cash due at the gate',
                    value: m ? rupees(m.cashDue) : null,
                    qualifier: m
                      ? `${rupees(m.cashCollected)} collected · ${m.totalOrders} ${m.totalOrders === 1 ? 'order' : 'orders'}`
                      : undefined,
                    loading: !m,
                  },
            ]}
          />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <CheckInPanel eventId={event.id} disabled={cancelled} />
            <EventTiersTable tiers={m?.tiers ?? event.ticketTiers ?? []} loading={!m} />
          </div>

          <EventTicketsTable tickets={m?.recentTickets ?? []} loading={!m} />
          <EventOrdersTable
            eventId={event.id}
            cancelled={cancelled}
            orders={m?.recentOrders ?? []}
            loading={!m}
          />
        </div>
      )}
    </Shell>
  )
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      {children}
    </div>
  )
}

function ManageActions({ event }: { event: EventItem }) {
  const [cancelOpen, setCancelOpen] = React.useState(false)
  const [deleteEvent, { isLoading: cancelling }] = useDeleteEventMutation()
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

  const cancel = async () => {
    try {
      await deleteEvent(event.id).unwrap()
      setCancelOpen(false)
      toast.success('Event cancelled')
    } catch (err) {
      toast.error(mutationErrorMessage(err, "Couldn't cancel the event. Try again."))
    }
  }

  return (
    <>
      <Button asChild variant="secondary" size="sm">
        <Link href={`/events/${event.id}`}>Event page</Link>
      </Button>
      <ShareButton url={`/events/${event.id}`} title={event.title} label="Share" />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="secondary" size="icon-sm" aria-label="More event actions">
            <DotsThreeIcon weight="bold" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-52">
          <DropdownMenuItem onSelect={addToCalendar}>
            <CalendarPlusIcon />
            Add to calendar
          </DropdownMenuItem>
          {mapsUrl && (
            <DropdownMenuItem asChild>
              <a href={mapsUrl} target="_blank" rel="noopener noreferrer">
                <MapTrifoldIcon />
                Open venue in Google Maps
              </a>
            </DropdownMenuItem>
          )}
          {!cancelled && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href={`/events/${event.id}/edit`}>
                  <PencilSimpleIcon />
                  Edit event
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem
                variant="destructive"
                onSelect={() => setCancelOpen(true)}
              >
                <ProhibitIcon />
                Cancel event
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        destructive
        title="Cancel this event?"
        description="It stops taking bookings. Riders with a pass or RSVP are told it is cancelled. Revvie does not refund money, so return any cash you collected."
        confirmLabel="Cancel event"
        cancelLabel="Keep event"
        loading={cancelling}
        onConfirm={cancel}
      />
    </>
  )
}
