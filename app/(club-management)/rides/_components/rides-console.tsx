'use client'

import * as React from 'react'
import Link from 'next/link'
import { PlusIcon } from '@phosphor-icons/react'

import {
  EmptyState,
  ErrorState,
  PageHeader,
  SearchInput,
  TablePagination,
  Toolbar,
} from '@/components/patterns'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { RideStatus } from '@/entities/ride/model'
import { useGetMyRidesQuery, useListRidesQuery } from '@/features/rides/api'
import type { RideSummary } from '@/features/rides/schemas'
import { useAuth } from '@/lib/use-auth'

import { RideRow, RideRowSkeleton } from './ride-row'

const MINE_PAGE_SIZE = 20
const UPCOMING_PAGE_SIZE = 20

type MineStatusFilter = 'all' | RideStatus

const MINE_STATUS_OPTIONS: { value: MineStatusFilter; label: string }[] = [
  { value: 'all', label: 'All statuses' },
  { value: 'PLANNED', label: 'Planned' },
  { value: 'IN_PROGRESS', label: 'Live' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
]

/** `/rides/mine` carries a loose end-of-ride snapshot; read the distance defensively. */
function summaryDistance(ride: RideSummary): number | null {
  const s = ride.summary as { totalDistanceKm?: unknown } | null
  return s && typeof s.totalDistanceKm === 'number' ? s.totalDistanceKm : null
}

export function RidesConsole() {
  const [tab, setTab] = React.useState<'mine' | 'upcoming'>('mine')

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        title="Rides"
        description="Plan rides, decide who rides with you, and look back on rides you led or joined. Live riding happens in the Revvie app."
        actions={
          <Button asChild>
            <Link href="/rides/create">
              <PlusIcon aria-hidden />
              Create ride
            </Link>
          </Button>
        }
      />

      <Tabs value={tab} onValueChange={(v) => setTab(v as 'mine' | 'upcoming')}>
        <TabsList variant="line" className="mb-5">
          <TabsTrigger value="mine">Your rides</TabsTrigger>
          <TabsTrigger value="upcoming">Upcoming on Revvie</TabsTrigger>
        </TabsList>
        <TabsContent value="mine">
          <MyRidesPanel />
        </TabsContent>
        <TabsContent value="upcoming">
          <UpcomingRidesPanel />
        </TabsContent>
      </Tabs>
    </div>
  )
}

/** `/rides/mine` is every ride you organised or rode on, so others' rides name their organiser. */
function MyRidesPanel() {
  const { user } = useAuth()
  const [status, setStatus] = React.useState<MineStatusFilter>('all')
  const [page, setPage] = React.useState(1)
  const { data, isLoading, isFetching, isError, error, refetch } = useGetMyRidesQuery({
    status,
    page,
    limit: MINE_PAGE_SIZE,
  })
  const rides = data?.items ?? []
  const total = data?.pagination.total

  return (
    <section aria-label="Your rides">
      <Toolbar
        filters={
          <Select
            value={status}
            onValueChange={(v) => {
              setStatus(v as MineStatusFilter)
              setPage(1)
            }}
          >
            <SelectTrigger className="w-48" aria-label="Filter by status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MINE_STATUS_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />

      {isError ? (
        <ErrorState
          what="load your rides"
          error={error}
          onRetry={refetch}
          retrying={isFetching}
        />
      ) : isLoading ? (
        <Card padding="none" className="overflow-hidden">
          <RideRowSkeleton />
        </Card>
      ) : rides.length === 0 ? (
        status === 'all' ? (
          <EmptyState
            art="map-pin"
            title="No rides yet"
            description="Set a meeting point, a time and the route. Riders can find it and ask to join, and you decide who rides."
            action={
              <Button asChild size="sm">
                <Link href="/rides/create">Create ride</Link>
              </Button>
            }
          />
        ) : (
          <EmptyState
            title="No rides with this status"
            description="Try another status, or show all of your rides."
            action={
              <Button size="sm" variant="secondary" onClick={() => setStatus('all')}>
                Show all rides
              </Button>
            }
          />
        )
      ) : (
        <Card padding="none" className="overflow-hidden" aria-busy={isFetching}>
          <ul className="divide-y divide-hairline">
            {rides.map((ride) => (
              <RideRow
                key={ride.id}
                id={ride.id}
                title={ride.title}
                status={ride.status}
                scheduledAt={ride.scheduledAt}
                startLocation={ride.startLocation}
                distanceKm={summaryDistance(ride)}
                organiser={
                  user && ride.creatorId !== user.id ? ride.creator?.name : null
                }
              />
            ))}
          </ul>
          <TablePagination
            page={page}
            pageSize={MINE_PAGE_SIZE}
            total={total}
            onPageChange={setPage}
            itemLabel="rides"
            loading={isFetching}
          />
        </Card>
      )}
    </section>
  )
}

function UpcomingRidesPanel() {
  const [search, setSearch] = React.useState('')
  const [page, setPage] = React.useState(1)
  const { data, isLoading, isFetching, isError, error, refetch } = useListRidesQuery({
    status: 'PLANNED',
    page,
    limit: UPCOMING_PAGE_SIZE,
    ...(search.trim() ? { search: search.trim() } : {}),
  })
  const rides = data?.items ?? []

  return (
    <section aria-label="Upcoming rides on Revvie">
      <Toolbar
        search={
          <SearchInput
            value={search}
            onValueChange={(v) => {
              setSearch(v)
              setPage(1)
            }}
            debounceMs={350}
            placeholder="Search title, description or start"
            aria-label="Search upcoming rides"
          />
        }
      />

      {isError ? (
        <ErrorState
          what="load upcoming rides"
          error={error}
          onRetry={refetch}
          retrying={isFetching}
        />
      ) : isLoading ? (
        <Card padding="none" className="overflow-hidden">
          <RideRowSkeleton />
        </Card>
      ) : rides.length === 0 ? (
        <EmptyState
          title={
            search.trim() ? 'No rides match your search' : 'No planned rides right now'
          }
          description={
            search.trim()
              ? 'Try a different word, or clear the search.'
              : 'Rides that riders plan in the app or here show up in this list.'
          }
          action={
            search.trim() ? (
              <Button size="sm" variant="secondary" onClick={() => setSearch('')}>
                Clear search
              </Button>
            ) : undefined
          }
        />
      ) : (
        <Card padding="none" className="overflow-hidden" aria-busy={isFetching}>
          <ul className="divide-y divide-hairline">
            {rides.map((ride) => (
              <RideRow
                key={ride.id}
                id={ride.id}
                title={ride.title}
                status={ride.status}
                scheduledAt={ride.scheduledAt}
                startLocation={ride.startLocation}
                riders={ride._count?.participants ?? null}
                distanceKm={ride.distance}
                organiser={ride.creator.name}
              />
            ))}
          </ul>
          <TablePagination
            page={page}
            pageSize={UPCOMING_PAGE_SIZE}
            total={data?.pagination.total}
            onPageChange={setPage}
            itemLabel="rides"
            loading={isFetching}
          />
        </Card>
      )}
    </section>
  )
}
