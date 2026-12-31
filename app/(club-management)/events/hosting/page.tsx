'use client'

import * as React from 'react'
import Link from 'next/link'
import { CaretRightIcon, PlusIcon, TicketIcon } from '@phosphor-icons/react'

import {
  EmptyState,
  ErrorState,
  PageHeader,
  SearchInput,
  TablePagination,
  Toolbar,
} from '@/components/patterns'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useClubContext } from '@/contexts/club-context'
import { useGetEventsQuery } from '@/features/events/api'
import { eventCategoryLabel, eventListingLabel } from '@/features/events/event-draft'
import type { EventItem } from '@/features/events/schemas'
import { formatShortDate, formatTime } from '@/features/rides/format'

/** `GET /events` returns 30 per page by default. */
const PAGE_SIZE = 30

type View = 'upcoming' | 'past' | 'club'

/**
 * The organiser's events console (in the club console shell). `/events` stays the public
 * browse page; hosts land here from the sidebar.
 */
export default function HostingEventsPage() {
  const { club } = useClubContext()
  const [view, setView] = React.useState<View>('upcoming')

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        title="Events"
        description="Events you host, with bookings and check-in. Riders browse and book on the public events page."
        actions={
          <>
            <Button asChild variant="secondary" size="sm">
              <Link href="/events/my-tickets">
                <TicketIcon aria-hidden />
                My tickets
              </Link>
            </Button>
            <Button asChild>
              <Link href="/events/create">
                <PlusIcon aria-hidden />
                Host an event
              </Link>
            </Button>
          </>
        }
      />
      <Tabs value={view} onValueChange={(v) => setView(v as View)}>
        <TabsList variant="line" className="mb-5">
          <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
          <TabsTrigger value="past">Past</TabsTrigger>
          {club && <TabsTrigger value="club">{club.name}</TabsTrigger>}
        </TabsList>
        <TabsContent value="upcoming">
          <EventsPanel
            filter="my_hosted"
            timeframe="upcoming"
            label="Upcoming events you host"
          />
        </TabsContent>
        <TabsContent value="past">
          <EventsPanel
            filter="my_hosted"
            timeframe="past"
            label="Past events you hosted"
          />
        </TabsContent>
        {club && (
          <TabsContent value="club">
            <EventsPanel
              clubId={club.id}
              timeframe="upcoming"
              label={`Upcoming ${club.name} events`}
            />
          </TabsContent>
        )}
      </Tabs>
      <p className="mt-6 type-caption text-text-muted">
        Looking for other riders&apos; events?{' '}
        <Link
          href="/events"
          className="font-medium text-brand-primary-text underline-offset-4 hover:underline"
        >
          Browse the public events page
        </Link>
        .
      </p>
    </div>
  )
}

function EventsPanel({
  filter,
  clubId,
  timeframe,
  label,
}: {
  filter?: 'my_hosted'
  clubId?: string
  timeframe: 'upcoming' | 'past'
  label: string
}) {
  const [search, setSearch] = React.useState('')
  const [page, setPage] = React.useState(1)
  const { data, isLoading, isFetching, isError, error, refetch } = useGetEventsQuery({
    ...(filter ? { filter } : {}),
    ...(clubId ? { clubId } : {}),
    timeframe,
    page,
    ...(search.trim() ? { search: search.trim() } : {}),
  })
  const events = data?.events ?? []

  return (
    <section aria-label={label}>
      <Toolbar
        search={
          <SearchInput
            value={search}
            onValueChange={(v) => {
              setSearch(v)
              setPage(1)
            }}
            debounceMs={350}
            placeholder="Search title, venue or description"
            aria-label={`Search ${label.toLowerCase()}`}
          />
        }
      />
      {isError ? (
        <ErrorState
          what="load events"
          error={error}
          onRetry={refetch}
          retrying={isFetching}
        />
      ) : isLoading ? (
        <Card padding="none" className="overflow-hidden">
          <ul aria-hidden className="divide-y divide-hairline">
            {Array.from({ length: 4 }, (_, i) => (
              <li
                key={i}
                className="flex min-h-16 flex-col justify-center gap-2 px-4 py-3"
              >
                <Skeleton className="h-4 w-56 rounded-[8px]" />
                <Skeleton className="h-3 w-72 max-w-full rounded-[6px]" />
              </li>
            ))}
          </ul>
        </Card>
      ) : events.length === 0 ? (
        search.trim() ? (
          <EmptyState
            title="No events match your search"
            action={
              <Button size="sm" variant="secondary" onClick={() => setSearch('')}>
                Clear search
              </Button>
            }
          />
        ) : filter === 'my_hosted' && timeframe === 'upcoming' ? (
          <EmptyState
            art="ticket"
            title="No upcoming events"
            description="Host a meetup, track day or rally. Riders book passes and you check them in with their ticket code."
            action={
              <Button asChild size="sm">
                <Link href="/events/create">Host an event</Link>
              </Button>
            }
          />
        ) : (
          <EmptyState
            title={timeframe === 'past' ? 'No past events' : 'No upcoming club events'}
            description={
              timeframe === 'past'
                ? 'Events you hosted show up here once they have started.'
                : 'Events hosted for this club show up here.'
            }
          />
        )
      ) : (
        <Card padding="none" className="overflow-hidden" aria-busy={isFetching}>
          <ul className="divide-y divide-hairline">
            {events.map((event) => (
              <EventRow key={event.id} event={event} />
            ))}
          </ul>
          <TablePagination
            page={page}
            pageSize={PAGE_SIZE}
            total={data?.total}
            onPageChange={setPage}
            itemLabel="events"
            loading={isFetching}
          />
        </Card>
      )}
    </section>
  )
}

function EventRow({ event }: { event: EventItem }) {
  const href = event.isHost ? `/events/${event.id}/manage` : `/events/${event.id}`
  const meta = [
    `${formatShortDate(event.scheduledAt)} · ${formatTime(event.scheduledAt)}`,
    event.location,
    event.club?.name,
  ].filter(Boolean)
  const numbers = [
    `${event.participantCount} going`,
    typeof event.ticketsSold === 'number'
      ? `${event.ticketsSold} ${event.ticketsSold === 1 ? 'pass' : 'passes'}`
      : null,
  ].filter(Boolean)

  return (
    <li>
      <Link
        href={href}
        className="group flex min-h-16 items-center gap-4 px-4 py-3 transition-colors hover:bg-elevated focus-visible:bg-elevated focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-primary"
      >
        <div className="min-w-0 flex-1">
          <p className="type-title-sm truncate text-text-primary">{event.title}</p>
          <p className="type-caption mt-0.5 truncate text-text-secondary">
            {meta.join(' · ')}
          </p>
          <p className="type-caption mt-0.5 tabular-nums text-text-muted sm:hidden">
            {numbers.join(' · ')}
          </p>
        </div>
        <p className="hidden shrink-0 type-caption tabular-nums text-text-secondary sm:block">
          {numbers.join(' · ')}
        </p>
        {event.status === 'CANCELLED' ? (
          <Badge tone="danger" size="sm" className="shrink-0">
            Cancelled
          </Badge>
        ) : (
          <Badge tone="neutral" size="sm" className="shrink-0">
            {eventCategoryLabel(event.category)}
          </Badge>
        )}
        {event.visibility !== 'PUBLIC' && (
          <Badge
            tone="neutral"
            appearance="outline"
            size="sm"
            className="hidden shrink-0 md:inline-flex"
          >
            {eventListingLabel(event.visibility)}
          </Badge>
        )}
        <CaretRightIcon aria-hidden className="size-4 shrink-0 text-text-muted" />
      </Link>
    </li>
  )
}
