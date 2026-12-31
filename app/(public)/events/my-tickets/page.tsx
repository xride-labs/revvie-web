'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

import {
  CopyButton,
  EmptyState,
  ErrorState,
  PageHeader,
  SectionHeader,
} from '@/components/patterns'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { SkeletonText } from '@/components/ui/skeleton'
import { useGetMyTicketsQuery } from '@/features/events/api'
import type { EventTicket } from '@/features/events/schemas'
import { formatLongDate, formatTime } from '@/features/rides/format'
import { useAuth } from '@/lib/use-auth'

interface EventGroup {
  eventId: string
  title: string
  scheduledAt: string | null
  location: string | null
  cancelled: boolean
  tickets: EventTicket[]
}

const STATUS: Record<
  EventTicket['status'],
  { label: string; tone: 'neutral' | 'live' | 'danger' }
> = {
  BOOKED: { label: 'Ready', tone: 'neutral' },
  USED: { label: 'Checked in', tone: 'live' },
  CANCELLED: { label: 'Cancelled', tone: 'danger' },
}

function groupByEvent(tickets: EventTicket[]): EventGroup[] {
  const map = new Map<string, EventGroup>()
  for (const t of tickets) {
    const key = t.event?.id ?? t.eventId
    const group = map.get(key) ?? {
      eventId: key,
      title: t.event?.title ?? 'Event',
      scheduledAt: t.event?.scheduledAt ?? null,
      location: t.event?.location ?? null,
      cancelled: t.event?.status === 'CANCELLED',
      tickets: [],
    }
    group.tickets.push(t)
    map.set(key, group)
  }
  return Array.from(map.values())
}

/** For any signed-in rider, so it sits with the public event pages, not in the club console. */
export default function MyTicketsPage() {
  const router = useRouter()
  const { hasSession, isPending } = useAuth()
  const { data, isLoading, isFetching, isError, error, refetch } = useGetMyTicketsQuery(
    undefined,
    { skip: !hasSession },
  )

  React.useEffect(() => {
    if (!isPending && !hasSession) router.replace('/login?next=/events/my-tickets')
  }, [isPending, hasSession, router])

  const [now] = React.useState(() => Date.now())
  const { upcoming, past, cancelled } = React.useMemo(() => {
    const groups = groupByEvent(data ?? [])
    const time = (g: EventGroup) =>
      g.scheduledAt ? new Date(g.scheduledAt).getTime() : 0
    const live = groups.filter((g) => !g.cancelled)
    return {
      upcoming: live.filter((g) => time(g) >= now).sort((a, b) => time(a) - time(b)),
      past: live.filter((g) => time(g) < now).sort((a, b) => time(b) - time(a)),
      cancelled: groups.filter((g) => g.cancelled).sort((a, b) => time(b) - time(a)),
    }
  }, [data, now])

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        back={{ href: '/events', label: 'Events' }}
        title="My tickets"
        description="Passes you booked. Show the ticket code at the gate; the booking email has the same code."
      />

      {isError ? (
        <ErrorState
          what="load your tickets"
          error={error}
          onRetry={refetch}
          retrying={isFetching}
        />
      ) : isPending || !hasSession || isLoading ? (
        <Card padding="lg">
          <SkeletonText lines={5} />
        </Card>
      ) : upcoming.length + past.length + cancelled.length === 0 ? (
        <EmptyState
          art="ticket"
          title="No tickets yet"
          description="Passes you book for events show up here with their ticket codes."
          action={
            <Button asChild size="sm">
              <Link href="/events">Browse events</Link>
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-8">
          {upcoming.length > 0 && (
            <TicketSection id="tickets-upcoming" title="Upcoming" groups={upcoming} />
          )}
          {past.length > 0 && (
            <TicketSection id="tickets-past" title="Past" groups={past} />
          )}
          {cancelled.length > 0 && (
            <TicketSection id="tickets-cancelled" title="Cancelled" groups={cancelled} />
          )}
        </div>
      )}
    </div>
  )
}

function TicketSection({
  id,
  title,
  groups,
}: {
  id: string
  title: string
  groups: EventGroup[]
}) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <SectionHeader id={id} title={title} />
      {groups.map((g) => (
        <Card key={g.eventId} padding="none" className="overflow-hidden">
          <div className="flex flex-col gap-1 border-b border-border px-4 py-3">
            <Link
              href={`/events/${g.eventId}`}
              className="type-title flex min-h-11 w-fit items-center text-text-primary underline-offset-4 hover:underline"
            >
              {g.title}
            </Link>
            <p className="type-caption text-text-secondary">
              {[
                g.scheduledAt
                  ? `${formatLongDate(g.scheduledAt)} at ${formatTime(g.scheduledAt)}`
                  : null,
                g.location,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
          <ul className="divide-y divide-hairline">
            {g.tickets.map((t) => {
              const status = STATUS[g.cancelled ? 'CANCELLED' : t.status]
              const order = t.order
              return (
                <li
                  key={t.id}
                  className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="type-body-dense text-text-primary">
                      {t.tier?.name ?? 'Pass'}
                    </p>
                    <p className="flex items-center gap-1 font-mono text-[13px] text-text-secondary">
                      {t.ticketCode}
                      <CopyButton value={t.ticketCode} what="ticket code" />
                    </p>
                    {order && (
                      <p className="type-caption text-text-muted">
                        Order {order.orderNumber}
                        {order.paymentMethod === 'CASH' && !g.cancelled
                          ? ' · Cash at the gate'
                          : ''}
                      </p>
                    )}
                  </div>
                  <Badge tone={status.tone} size="sm">
                    {status.label}
                  </Badge>
                </li>
              )
            })}
          </ul>
        </Card>
      ))}
    </section>
  )
}
