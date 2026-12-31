'use client'

import { useState } from 'react'
import Link from 'next/link'

import {
  EmptyState,
  ErrorState,
  SearchInput,
  TableMessageRow,
  TablePagination,
  TableSkeletonRows,
  Toolbar,
} from '@/components/patterns'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useGetClubRidesPageQuery } from '@/features/club-console/api'
import { formatDateTime, formatNumber, rideStatusCopy } from '@/features/club-console/lib'
import type { ClubRideStatus } from '@/features/club-console/schemas'

const PAGE_SIZE = 20
type StatusFilter = ClubRideStatus | 'ALL'

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'ALL', label: 'All statuses' },
  { value: 'PLANNED', label: 'Planned' },
  { value: 'IN_PROGRESS', label: 'Live' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
]

/** Club rides from `GET /clubs/:id/rides` with the API's own status filter, search and total. */
// No "Plan a ride" action here: POST /rides has no clubId, so a ride created from the web lands
// outside GET /clubs/:id/rides. Club rides are planned from a club group in the mobile app
// (POST /rides with a club friendGroupId), which web does not expose yet.
export function RidesTab({ clubId }: { clubId: string }) {
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState<StatusFilter>('ALL')
  const [search, setSearch] = useState('')
  const { data, isLoading, isFetching, isError, error, refetch } = useGetClubRidesPageQuery({
    clubId,
    page,
    status: status === 'ALL' ? undefined : status,
    search,
  })
  const rides = data?.items ?? []
  const total = data?.pagination.total
  const filtered = status !== 'ALL' || !!search

  return (
    <section aria-label="Club rides">
      <Toolbar
        search={
          <SearchInput
            value={search}
            onValueChange={(v) => {
              setSearch(v)
              setPage(1)
            }}
            debounceMs={300}
            placeholder="Search rides"
          />
        }
        filters={
          <Select
            value={status}
            onValueChange={(v) => {
              setStatus(v as StatusFilter)
              setPage(1)
            }}
          >
            <SelectTrigger size="sm" aria-label="Filter by status" className="min-w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />

      {isError ? (
        <ErrorState what="load rides" error={error} onRetry={refetch} retrying={isFetching} />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <Table aria-label="Rides" aria-busy={isFetching}>
            <TableHeader>
              <TableRow>
                <TableHead>Ride</TableHead>
                <TableHead className="hidden md:table-cell">Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead numeric className="hidden sm:table-cell">
                  Riders
                </TableHead>
                <TableHead numeric className="hidden lg:table-cell">
                  Distance
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableSkeletonRows rows={5} columns={5} />
              ) : rides.length === 0 ? (
                <TableMessageRow colSpan={5}>
                  <EmptyState
                    bare
                    title={filtered ? 'No rides match these filters' : 'No club rides yet'}
                    description={
                      filtered
                        ? 'Change the status or search.'
                        : 'Rides planned for this club in the Revvie app appear here.'
                    }
                  />
                </TableMessageRow>
              ) : (
                rides.map((ride) => {
                  const s = rideStatusCopy(ride.status)
                  const riders = ride._count?.participants ?? ride.participantCount ?? null
                  return (
                    <TableRow key={ride.id}>
                      <TableCell primary className="whitespace-normal">
                        <div className="flex min-w-0 flex-col">
                          <Link
                            href={`/rides/${ride.id}`}
                            className="w-fit type-title-sm text-text-primary hover:underline hover:underline-offset-4"
                          >
                            {ride.title}
                          </Link>
                          <span className="type-caption text-text-secondary">
                            <span className="md:hidden">{formatDateTime(ride.scheduledAt)} · </span>
                            {ride.startLocation ?? '—'}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="hidden text-text-secondary md:table-cell">
                        {formatDateTime(ride.scheduledAt)}
                      </TableCell>
                      <TableCell>
                        <Badge tone={s.tone} size="sm" dot={s.tone === 'live'}>
                          {s.label}
                        </Badge>
                      </TableCell>
                      <TableCell numeric className="hidden sm:table-cell">
                        {formatNumber(riders)}
                      </TableCell>
                      <TableCell numeric className="hidden lg:table-cell">
                        {ride.distance !== null ? `${formatNumber(ride.distance, 1)} km` : '—'}
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
          {(total ?? 0) > PAGE_SIZE && (
            <TablePagination
              page={page}
              pageSize={PAGE_SIZE}
              total={total}
              onPageChange={setPage}
              itemLabel="rides"
              loading={isFetching}
            />
          )}
        </Card>
      )}
    </section>
  )
}
