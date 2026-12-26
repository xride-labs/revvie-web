'use client'

import * as React from 'react'
import Link from 'next/link'
import { PlusIcon, TicketIcon } from '@phosphor-icons/react'

import {
  EmptyState,
  ErrorState,
  PageHeader,
  SearchInput,
  TablePagination,
} from '@/components/patterns'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useGetEventsQuery, useListPublicEventsQuery } from '@/features/events/api'
import { EVENT_CATEGORIES, eventCategoryLabel, formatRupees } from '@/features/events/event-draft'
import type { EventItem } from '@/features/events/schemas'
import { formatShortDate, formatTime } from '@/features/rides/format'
import { useAuth } from '@/lib/use-auth'
import { cn } from '@/lib/utils'

/** Both `GET /events` and `GET /public/events` page at 30 by default. */
const PAGE_SIZE = 30

type Scope = 'all' | 'my_rsvps'

export default function EventsPage() {
  const { isAuthenticated, isPending: authPending } = useAuth()
  const [category, setCategory] = React.useState<string>('ALL')
  const [search, setSearch] = React.useState('')
  const [scope, setScope] = React.useState<Scope>('all')
  const [page, setPage] = React.useState(1)

  const params = {
    ...(category !== 'ALL' ? { category } : {}),
    ...(search.trim() ? { search: search.trim() } : {}),
    page,
  }
  // Signed in: the full list (including club-only events and your RSVP state).
  // Signed out: PUBLIC events only.
  const authed = useGetEventsQuery(
    { ...params, ...(scope === 'my_rsvps' ? { filter: 'my_rsvps' } : {}) },
    { skip: authPending || !isAuthenticated },
  )
  const anon = useListPublicEventsQuery(params, { skip: authPending || isAuthenticated })
  const q = isAuthenticated ? authed : anon
  const loading = authPending || q.isLoading
  const events = q.data?.events ?? []
  const filtered = category !== 'ALL' || !!search.trim() || scope !== 'all'

  const resetPage = <T,>(fn: (v: T) => void) => (v: T) => {
    fn(v)
    setPage(1)
  }

  return (
    <div className="mx-auto w-full max-w-[80rem] px-4 py-8 lg:px-6 lg:py-12">
      <PageHeader
        title="Events"
        description="Meetups, track days, rallies and workshops hosted by riders and clubs on Revvie."
        actions={
          <>
            {isAuthenticated && (
              <Button asChild variant="secondary" size="sm">
                <Link href="/events/my-tickets">
                  <TicketIcon aria-hidden />
                  My tickets
                </Link>
              </Button>
            )}
            <Button asChild>
              <Link href={isAuthenticated ? '/events/create' : '/login?next=/events/create'}>
                <PlusIcon aria-hidden />
                Host an event
              </Link>
            </Button>
          </>
        }
      />

      <div className="flex flex-col gap-3 pb-6 lg:flex-row lg:items-center">
        <SearchInput
          value={search}
          onValueChange={resetPage(setSearch)}
          debounceMs={350}
          placeholder="Search title, venue or city"
          aria-label="Search events"
          className="w-full lg:max-w-sm"
        />
        <div
          role="group"
          aria-label="Filter by type"
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:px-0"
        >
          {[{ value: 'ALL', label: 'All types' }, ...EVENT_CATEGORIES].map((c) => {
            const active = category === c.value
            return (
              <button
                key={c.value}
                type="button"
                aria-pressed={active}
                onClick={() => resetPage(setCategory)(c.value)}
                className={cn(
                  'inline-flex min-h-11 shrink-0 items-center rounded-full border px-3.5 text-[13px] transition-colors',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary',
                  active
                    ? 'border-brand-primary bg-brand-primary-soft font-display font-bold text-brand-primary-text'
                    : 'border-border bg-surface font-medium text-text-secondary hover:text-text-primary',
                )}
              >
                {c.label}
              </button>
            )
          })}
        </div>
        {isAuthenticated && (
          <div role="group" aria-label="Show" className="flex gap-2 lg:ml-auto">
            {(
              [
                { value: 'all', label: 'All events' },
                { value: 'my_rsvps', label: 'Going' },
              ] as const
            ).map((s) => (
              <Button
                key={s.value}
                type="button"
                size="sm"
                variant={scope === s.value ? 'default' : 'secondary'}
                aria-pressed={scope === s.value}
                onClick={() => resetPage(setScope)(s.value)}
              >
                {s.label}
              </Button>
            ))}
          </div>
        )}
      </div>

      {q.isError ? (
        <ErrorState what="load events" error={q.error} onRetry={q.refetch} retrying={q.isFetching} />
      ) : loading ? (
        <ul aria-hidden className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <li key={i}>
              <Card padding="none" className="overflow-hidden">
                <Skeleton className="aspect-[16/9] w-full rounded-none" />
                <div className="flex flex-col gap-2 p-4">
                  <Skeleton className="h-4 w-2/3 rounded-[8px]" />
                  <Skeleton className="h-3 w-1/2 rounded-[6px]" />
                </div>
              </Card>
            </li>
          ))}
        </ul>
      ) : events.length === 0 ? (
        filtered ? (
          <EmptyState
            title="No events match"
            description="Try another type or search, or show everything."
            action={
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setCategory('ALL')
                  setSearch('')
                  setScope('all')
                  setPage(1)
                }}
              >
                Show all events
              </Button>
            }
          />
        ) : (
          <EmptyState
            art="ticket"
            title="No upcoming events yet"
            description="Club managers and organisers can host the first one."
            action={
              <Button asChild size="sm" className="min-w-[140px] rounded-full">
                <Link href={isAuthenticated ? '/events/create' : '/login?next=/events/create'}>
                  Host an event
                </Link>
              </Button>
            }
          />
        )
      ) : (
        <>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy={q.isFetching}>
            {events.map((event) => (
              <li key={event.id}>
                <EventCard event={event} />
              </li>
            ))}
          </ul>
          {(q.data?.totalPages ?? 1) > 1 && (
            <TablePagination
              className="mt-6 border-t-0 px-0"
              page={page}
              pageSize={PAGE_SIZE}
              total={q.data?.total}
              onPageChange={setPage}
              itemLabel="events"
              loading={q.isFetching}
            />
          )}
        </>
      )}
    </div>
  )
}

function EventCard({ event }: { event: EventItem }) {
  const lowest = event.ticketTiers?.length
    ? Math.min(...event.ticketTiers.map((t) => t.price))
    : (event.price ?? 0)
  const priceLabel =
    event.ticketTiers && event.ticketTiers.length > 1 && lowest > 0
      ? `From ${formatRupees(lowest)}`
      : formatRupees(lowest)

  return (
    <Link
      href={`/events/${event.id}`}
      className="group flex h-full flex-col overflow-hidden rounded-lg border border-border bg-surface transition-colors hover:border-border-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary active:scale-[0.98] motion-reduce:active:scale-100"
    >
      {event.bannerImage && (
        <img
          src={event.bannerImage}
          alt=""
          loading="lazy"
          className="aspect-[16/9] w-full bg-elevated object-cover"
        />
      )}
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <p className="type-eyebrow">{eventCategoryLabel(event.category)}</p>
        <h2 className="type-title text-text-primary group-hover:underline group-hover:underline-offset-4">
          {event.title}
        </h2>
        <p className="type-caption text-text-secondary">
          {formatShortDate(event.scheduledAt)} · {formatTime(event.scheduledAt)}
          {event.location ? ` · ${event.location}` : ''}
        </p>
        {event.club && <p className="type-caption text-text-muted">{event.club.name}</p>}
        <p className="mt-auto flex items-center justify-between gap-3 pt-3 type-caption tabular-nums text-text-secondary">
          <span>
            {event.participantCount} going
            {event.isAttending ? ' · including you' : ''}
          </span>
          <span className="font-display font-semibold text-text-primary">{priceLabel}</span>
        </p>
      </div>
    </Link>
  )
}
