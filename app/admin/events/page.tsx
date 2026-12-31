'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowSquareOutIcon, StarIcon } from '@phosphor-icons/react'

import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { toast } from '@/components/ui/sonner'
import { TableCell, TableHead, TableRow } from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  PageHeader,
  RowActions,
  SearchInput,
  StatStrip,
  Toolbar,
  describeError,
  type RowAction,
} from '@/components/patterns'
import {
  useGetAdminEventsQuery,
  useSetEventFeaturedMutation,
  type AdminEventRow,
  type AdminEventsArgs,
} from '@/features/admin/api/moderation'

import { AdminTableCard, ClearFiltersButton } from '../_components/admin-table-card'
import {
  PAGE_SIZE,
  formatCount,
  formatDateTime,
  humanize,
  totalOf,
} from '../_lib/moderation'
import { useConsumerHref } from '@/components/admin/admin-viewer'
import { useUrlSearch } from '../_lib/use-url-search'

const COLUMNS = 6

function EventTotals() {
  const upcoming = useGetAdminEventsQuery({ timeframe: 'upcoming', limit: 1 })
  const featured = useGetAdminEventsQuery({
    timeframe: 'upcoming',
    limit: 1,
    featuredOnly: true,
  })
  return (
    <section aria-label="Event totals">
      <StatStrip
        items={[
          {
            key: 'upcoming',
            label: 'Upcoming events',
            value: totalOf(upcoming),
            loading: upcoming.isLoading,
            qualifier: 'Not cancelled',
          },
          {
            key: 'featured',
            label: 'Featured',
            value: totalOf(featured),
            loading: featured.isLoading,
            qualifier: 'Upcoming only',
          },
        ]}
      />
    </section>
  )
}

/**
 * Events curation. The backend has no admin events list, so this reads the signed-in events
 * feed (`GET /events`, which leaves out cancelled events) and toggles featuring through
 * `PATCH /admin/events/:id/featured`.
 */
export default function AdminEventsPage() {
  const toConsumer = useConsumerHref()
  const router = useRouter()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useUrlSearch(() => setPage(1))
  const [timeframe, setTimeframe] = useState<AdminEventsArgs['timeframe']>('upcoming')
  const [featuredOnly, setFeaturedOnly] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)

  const args = useMemo<AdminEventsArgs>(
    () => ({
      timeframe,
      page,
      limit: PAGE_SIZE,
      ...(search.trim() ? { search: search.trim() } : {}),
      ...(featuredOnly ? { featuredOnly } : {}),
    }),
    [timeframe, page, search, featuredOnly],
  )
  const filtered = !!search.trim() || featuredOnly
  const list = useGetAdminEventsQuery(args)
  const [setFeatured] = useSetEventFeaturedMutation()
  const events = list.data?.items ?? []

  const toggleFeatured = async (e: AdminEventRow) => {
    setBusyId(e.id)
    try {
      await setFeatured({ id: e.id, isFeatured: !e.isFeatured }).unwrap()
      toast.success(
        e.isFeatured ? `${e.title} is no longer featured` : `${e.title} is now featured`,
      )
    } catch (err) {
      toast.error('Couldn’t change featuring', {
        description: describeError(err).message,
      })
    } finally {
      setBusyId(null)
    }
  }

  const clearFilters = () => {
    setSearch('')
    setFeaturedOnly(false)
    setPage(1)
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Events"
        description="Choose which events are featured to riders. Hosts manage their own events; cancelled events are not listed here."
      />

      <EventTotals />

      <div>
        <Toolbar
          search={
            <SearchInput
              value={search}
              onValueChange={setSearch}
              debounceMs={300}
              placeholder="Search title, description or place"
              aria-label="Search events"
            />
          }
          filters={
            <>
              <Tabs
                value={timeframe}
                onValueChange={(v) => {
                  setTimeframe(v as AdminEventsArgs['timeframe'])
                  setPage(1)
                }}
              >
                <TabsList variant="segmented" aria-label="When">
                  <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
                  <TabsTrigger value="past">Past</TabsTrigger>
                </TabsList>
              </Tabs>
              <label
                htmlFor="events-featured-only"
                className="flex min-h-11 cursor-pointer items-center gap-2.5 px-1 type-body-dense text-text-primary"
              >
                <Checkbox
                  id="events-featured-only"
                  checked={featuredOnly}
                  onCheckedChange={(v) => {
                    setFeaturedOnly(v === true)
                    setPage(1)
                  }}
                />
                Featured only
              </label>
            </>
          }
        />

        <AdminTableCard
          label="Events"
          columns={COLUMNS}
          what="load events"
          loading={list.isLoading}
          fetching={list.isFetching}
          error={list.isError ? list.error : undefined}
          onRetry={() => void list.refetch()}
          isEmpty={events.length === 0}
          emptyTitle={
            filtered
              ? 'No events match these filters'
              : timeframe === 'upcoming'
                ? 'No upcoming events'
                : 'No past events'
          }
          emptyDescription={
            filtered ? 'Try a different search, or show every event.' : undefined
          }
          emptyAction={
            filtered ? <ClearFiltersButton onClick={clearFilters} /> : undefined
          }
          page={page}
          pageSize={PAGE_SIZE}
          total={list.data?.pagination.total}
          onPageChange={setPage}
          itemLabel="events"
          head={
            <TableRow>
              <TableHead>Event</TableHead>
              <TableHead className="hidden md:table-cell">Date</TableHead>
              <TableHead className="hidden lg:table-cell">Type</TableHead>
              <TableHead numeric className="hidden sm:table-cell">
                Going
              </TableHead>
              <TableHead>Featured</TableHead>
              <TableHead className="w-12">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          }
        >
          {events.map((e) => {
            const actions: RowAction[] = [
              {
                label: e.isFeatured ? 'Stop featuring' : 'Feature',
                icon: StarIcon,
                disabled: busyId === e.id,
                onSelect: () => void toggleFeatured(e),
              },
              {
                label: 'Open event page',
                icon: ArrowSquareOutIcon,
                onSelect: () => router.push(toConsumer(`/events/${e.id}`)),
              },
            ]
            return (
              <TableRow key={e.id}>
                <TableCell primary>
                  <span className="block max-w-[18rem] truncate type-title-sm text-text-primary">
                    {e.title}
                  </span>
                  <span className="block max-w-[18rem] truncate type-caption text-text-muted">
                    {[e.club?.name ?? e.creator?.name, e.location]
                      .filter(Boolean)
                      .join(' · ') || '—'}
                  </span>
                </TableCell>
                <TableCell className="hidden text-text-secondary tabular-nums md:table-cell">
                  {formatDateTime(e.scheduledAt) ?? '—'}
                </TableCell>
                <TableCell className="hidden text-text-secondary lg:table-cell">
                  {[
                    e.category ? humanize(e.category) : null,
                    e.visibility ? humanize(e.visibility) : null,
                  ]
                    .filter(Boolean)
                    .join(' · ') || '—'}
                </TableCell>
                <TableCell numeric className="hidden sm:table-cell">
                  {formatCount(e.participantCount) ?? '—'}
                </TableCell>
                <TableCell>
                  {e.isFeatured ? (
                    <Badge tone="brand" size="sm">
                      Featured
                    </Badge>
                  ) : (
                    <span className="text-text-muted">—</span>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <RowActions actions={actions} label={`Actions for ${e.title}`} />
                </TableCell>
              </TableRow>
            )
          })}
        </AdminTableCard>
      </div>
    </div>
  )
}
