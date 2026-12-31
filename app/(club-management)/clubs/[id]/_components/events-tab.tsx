'use client'

import { useState } from 'react'
import Link from 'next/link'

import {
  EmptyState,
  ErrorState,
  SectionHeader,
  TableMessageRow,
  TablePagination,
  TableSkeletonRows,
} from '@/components/patterns'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatDateTime, formatNumber, formatPrice } from '@/features/club-console/lib'
import { useGetEventsQuery } from '@/features/events/api'

const EVENT_STATUS: Record<string, { label: string; tone: 'info' | 'live' | 'neutral' | 'danger' }> = {
  PLANNED: { label: 'Planned', tone: 'info' },
  ONGOING: { label: 'On now', tone: 'live' },
  COMPLETED: { label: 'Completed', tone: 'neutral' },
  CANCELLED: { label: 'Cancelled', tone: 'danger' },
}

/** Club events (`GET /events?clubId=`) with the API's paging. */
export function EventsTab({ clubId, canCreate }: { clubId: string; canCreate: boolean }) {
  const [page, setPage] = useState(1)
  const { data, isLoading, isFetching, isError, error, refetch } = useGetEventsQuery({
    clubId,
    page,
  })
  const events = data?.events ?? []

  return (
    <section aria-labelledby="club-events-heading">
      <SectionHeader
        id="club-events-heading"
        title="Events"
        action={
          canCreate ? (
            <Button asChild variant="secondary" size="sm">
              <Link href={`/events/create?clubId=${encodeURIComponent(clubId)}`}>Create event</Link>
            </Button>
          ) : null
        }
      />
      {isError ? (
        <ErrorState what="load events" error={error} onRetry={refetch} retrying={isFetching} />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <Table aria-label="Club events" aria-busy={isFetching}>
            <TableHeader>
              <TableRow>
                <TableHead>Event</TableHead>
                <TableHead className="hidden md:table-cell">Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead numeric className="hidden sm:table-cell">
                  Going
                </TableHead>
                <TableHead numeric className="hidden lg:table-cell">
                  Price
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableSkeletonRows rows={4} columns={5} />
              ) : events.length === 0 ? (
                <TableMessageRow colSpan={5}>
                  <EmptyState
                    bare
                    title="No club events yet"
                    description="Events hosted by this club appear here."
                  />
                </TableMessageRow>
              ) : (
                events.map((event) => {
                  const s = EVENT_STATUS[event.status] ?? {
                    label: event.status,
                    tone: 'neutral' as const,
                  }
                  return (
                    <TableRow key={event.id}>
                      <TableCell primary className="whitespace-normal">
                        <div className="flex min-w-0 flex-col">
                          <Link
                            href={`/events/${event.id}`}
                            className="w-fit type-title-sm text-text-primary hover:underline hover:underline-offset-4"
                          >
                            {event.title}
                          </Link>
                          <span className="type-caption text-text-secondary">
                            <span className="md:hidden">{formatDateTime(event.scheduledAt)} · </span>
                            {event.location || '—'}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="hidden text-text-secondary md:table-cell">
                        {formatDateTime(event.scheduledAt)}
                      </TableCell>
                      <TableCell>
                        <Badge tone={s.tone} size="sm" dot={s.tone === 'live'}>
                          {s.label}
                        </Badge>
                      </TableCell>
                      <TableCell numeric className="hidden sm:table-cell">
                        {formatNumber(event.participantCount)}
                      </TableCell>
                      <TableCell numeric className="hidden lg:table-cell">
                        {event.price ? formatPrice(event.price) : 'Free'}
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
          {(page > 1 || data?.hasMore) && (
            <TablePagination
              page={page}
              pageSize={20}
              hasNext={data?.hasMore}
              onPageChange={setPage}
              itemLabel="events"
              loading={isFetching}
            />
          )}
        </Card>
      )}
    </section>
  )
}
