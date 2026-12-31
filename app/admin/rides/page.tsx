'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowSquareOutIcon,
  EyeIcon,
  ProhibitIcon,
  StarIcon,
  TrashIcon,
} from '@phosphor-icons/react'

import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from '@/components/ui/sonner'
import { TableCell, TableHead, TableRow } from '@/components/ui/table'
import {
  ConfirmDialog,
  PageHeader,
  RowActions,
  SearchInput,
  StatStrip,
  Toolbar,
  describeError,
  type RowAction,
} from '@/components/patterns'
import { ExportCsvButton } from '@/components/admin/export-csv-button'
import {
  useDeleteRideMutation,
  useGetRidesQuery,
  useLazyGetRidesQuery,
  useUpdateRideStatusMutation,
} from '@/features/admin/api'
import {
  useSetRideFeaturedMutation,
  type AdminRideRow,
} from '@/features/admin/api/moderation'
import { EXPORT_PAGE_SIZE, type CsvColumn } from '@/features/admin/csv-export'

import {
  AdminTableCard,
  ClearFiltersButton,
  RowTitleButton,
} from '../_components/admin-table-card'
import {
  PAGE_SIZE,
  RIDE_STATUS,
  canCancelRide,
  formatDateTime,
  statusStyle,
  totalOf,
} from '../_lib/moderation'
import { useUrlSearch } from '../_lib/use-url-search'
import { RideDetailSheet } from './_components/ride-detail-sheet'
import { useConsumerHref } from '@/components/admin/admin-viewer'

const COLUMNS = 6
const STATUS_OPTIONS = [
  'PLANNED',
  'IN_PROGRESS',
  'PAUSED',
  'COMPLETED',
  'CANCELLED',
] as const

const RIDE_CSV_COLUMNS: CsvColumn<AdminRideRow>[] = [
  { header: 'Ride ID', value: (r) => r.id },
  { header: 'Title', value: (r) => r.title },
  { header: 'Status', value: (r) => r.status },
  { header: 'Featured', value: (r) => (r.isFeatured ? 'yes' : 'no') },
  { header: 'Organiser', value: (r) => r.creator?.name },
  { header: 'Organiser ID', value: (r) => r.creator?.id },
  { header: 'Start', value: (r) => r.startLocation },
  { header: 'Destination', value: (r) => r.endLocation },
  { header: 'Scheduled', value: (r) => r.scheduledAt },
  { header: 'Distance (km)', value: (r) => r.distance },
  { header: 'Riders', value: (r) => r._count?.participants },
  { header: 'Created', value: (r) => r.createdAt },
]

function RideTotals() {
  const all = useGetRidesQuery({ limit: 1 })
  const planned = useGetRidesQuery({ limit: 1, status: 'PLANNED' })
  const live = useGetRidesQuery({ limit: 1, status: 'IN_PROGRESS' })
  const done = useGetRidesQuery({ limit: 1, status: 'COMPLETED' })
  return (
    <section aria-label="Ride totals">
      <StatStrip
        items={[
          {
            key: 'all',
            label: 'Rides',
            value: totalOf(all),
            loading: all.isLoading,
            qualifier: 'All time',
          },
          {
            key: 'planned',
            label: 'Planned',
            value: totalOf(planned),
            loading: planned.isLoading,
          },
          {
            key: 'live',
            label: 'In progress',
            value: totalOf(live),
            loading: live.isLoading,
          },
          {
            key: 'done',
            label: 'Completed',
            value: totalOf(done),
            loading: done.isLoading,
          },
        ]}
      />
    </section>
  )
}

type Pending = { kind: 'cancel' | 'delete'; ride: AdminRideRow } | null

export default function AdminRidesPage() {
  const toConsumer = useConsumerHref()
  const router = useRouter()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useUrlSearch(() => setPage(1))
  const [status, setStatus] = useState<string>('all')
  const [detail, setDetail] = useState<AdminRideRow | null>(null)
  const [pending, setPending] = useState<Pending>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const filters = useMemo(
    () => ({
      ...(search.trim() ? { search: search.trim() } : {}),
      ...(status !== 'all' ? { status } : {}),
    }),
    [search, status],
  )
  const filtered = Object.keys(filters).length > 0

  const list = useGetRidesQuery({ ...filters, page, limit: PAGE_SIZE })
  const [fetchRides] = useLazyGetRidesQuery()
  const [setRideFeatured] = useSetRideFeaturedMutation()
  const [updateStatus, { isLoading: cancelling }] = useUpdateRideStatusMutation()
  const [deleteRide, { isLoading: deleting }] = useDeleteRideMutation()

  const rides = (list.data?.items ?? []) as AdminRideRow[]
  const current = detail ? (rides.find((r) => r.id === detail.id) ?? detail) : null

  const toggleFeatured = async (ride: AdminRideRow) => {
    setBusyId(ride.id)
    try {
      await setRideFeatured({ id: ride.id, isFeatured: !ride.isFeatured }).unwrap()
      toast.success(
        ride.isFeatured
          ? `${ride.title} is no longer featured`
          : `${ride.title} is now featured`,
      )
      setDetail((d) =>
        d && d.id === ride.id ? { ...d, isFeatured: !ride.isFeatured } : d,
      )
    } catch (err) {
      toast.error('Couldn’t change featuring', {
        description: describeError(err).message,
      })
    } finally {
      setBusyId(null)
    }
  }

  const confirmPending = async () => {
    if (!pending) return
    const { ride } = pending
    try {
      if (pending.kind === 'cancel') {
        await updateStatus({ rideId: ride.id, status: 'CANCELLED' }).unwrap()
        setDetail((d) => (d && d.id === ride.id ? { ...d, status: 'CANCELLED' } : d))
        toast.success(`Cancelled ${ride.title}`)
      } else {
        await deleteRide(ride.id).unwrap()
        if (detail?.id === ride.id) setDetail(null)
        toast.success(`Deleted ${ride.title}`)
      }
      setPending(null)
    } catch (err) {
      toast.error(
        pending.kind === 'cancel'
          ? 'Couldn’t cancel the ride'
          : 'Couldn’t delete the ride',
        {
          description: describeError(err).message,
        },
      )
    }
  }

  const clearFilters = () => {
    setSearch('')
    setStatus('all')
    setPage(1)
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Rides"
        description="Every ride created on Revvie. Feature rides in discovery, cancel a ride, or remove it. Live tracking stays in the mobile app."
        actions={
          <ExportCsvButton
            what="rides"
            columns={RIDE_CSV_COLUMNS}
            fetchPage={async (p) => {
              const res = await fetchRides({
                ...filters,
                page: p,
                limit: EXPORT_PAGE_SIZE,
              }).unwrap()
              return { ...res, items: res.items as AdminRideRow[] }
            }}
            disabled={list.isError}
          />
        }
      />

      <RideTotals />

      <div>
        <Toolbar
          search={
            <SearchInput
              value={search}
              onValueChange={setSearch}
              debounceMs={300}
              placeholder="Search title, description or start"
              aria-label="Search rides"
            />
          }
          filters={
            <Select
              value={status}
              onValueChange={(v) => {
                setStatus(v)
                setPage(1)
              }}
            >
              <SelectTrigger className="w-44" aria-label="Filter by status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {STATUS_OPTIONS.map((s) => (
                  <SelectItem key={s} value={s}>
                    {RIDE_STATUS[s].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          }
        />

        <AdminTableCard
          label="Rides"
          columns={COLUMNS}
          what="load rides"
          loading={list.isLoading}
          fetching={list.isFetching}
          error={list.isError ? list.error : undefined}
          onRetry={() => void list.refetch()}
          isEmpty={rides.length === 0}
          emptyTitle={filtered ? 'No rides match these filters' : 'No rides yet'}
          emptyDescription={filtered ? 'Try a different search or status.' : undefined}
          emptyAction={
            filtered ? <ClearFiltersButton onClick={clearFilters} /> : undefined
          }
          page={page}
          pageSize={PAGE_SIZE}
          total={list.data?.pagination.total}
          onPageChange={setPage}
          itemLabel="rides"
          head={
            <TableRow>
              <TableHead>Ride</TableHead>
              <TableHead className="hidden md:table-cell">Organiser</TableHead>
              <TableHead className="hidden lg:table-cell">Scheduled</TableHead>
              <TableHead numeric className="hidden sm:table-cell">
                Riders
              </TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-12">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          }
        >
          {rides.map((ride) => {
            const st = statusStyle(RIDE_STATUS, ride.status)
            const actions: RowAction[] = [
              { label: 'View details', icon: EyeIcon, onSelect: () => setDetail(ride) },
              {
                label: 'Open ride page',
                icon: ArrowSquareOutIcon,
                onSelect: () => router.push(toConsumer(`/rides/${ride.id}`)),
              },
              {
                label: ride.isFeatured ? 'Stop featuring' : 'Feature in discovery',
                icon: StarIcon,
                disabled: busyId === ride.id,
                onSelect: () => void toggleFeatured(ride),
              },
              ...(canCancelRide(ride.status)
                ? [
                    {
                      label: 'Cancel ride',
                      icon: ProhibitIcon,
                      destructive: true,
                      separated: true,
                      onSelect: () => setPending({ kind: 'cancel', ride }),
                    },
                  ]
                : []),
              {
                label: 'Delete ride',
                icon: TrashIcon,
                destructive: true,
                separated: !canCancelRide(ride.status),
                onSelect: () => setPending({ kind: 'delete', ride }),
              },
            ]
            return (
              <TableRow key={ride.id}>
                <TableCell primary>
                  <RowTitleButton
                    onClick={() => setDetail(ride)}
                    title={ride.title}
                    caption={
                      [ride.startLocation, ride.endLocation]
                        .filter(Boolean)
                        .join(' to ') || undefined
                    }
                  />
                </TableCell>
                <TableCell className="hidden max-w-[12rem] truncate text-text-secondary md:table-cell">
                  {ride.creator?.name || '—'}
                </TableCell>
                <TableCell className="hidden text-text-secondary tabular-nums lg:table-cell">
                  {formatDateTime(ride.scheduledAt) ?? '—'}
                </TableCell>
                <TableCell numeric className="hidden sm:table-cell">
                  {(ride._count?.participants ?? 0).toLocaleString('en-IN')}
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    <Badge tone={st.tone} size="sm">
                      {st.label}
                    </Badge>
                    {ride.isFeatured && (
                      <Badge tone="neutral" appearance="outline" size="sm">
                        Featured
                      </Badge>
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <RowActions actions={actions} label={`Actions for ${ride.title}`} />
                </TableCell>
              </TableRow>
            )
          })}
        </AdminTableCard>
      </div>

      <RideDetailSheet
        ride={current}
        onOpenChange={(o) => !o && setDetail(null)}
        onToggleFeatured={(r) => void toggleFeatured(r)}
        onCancel={(r) => setPending({ kind: 'cancel', ride: r })}
        busy={!!current && busyId === current.id}
      />

      <ConfirmDialog
        open={!!pending}
        onOpenChange={(o) => !o && setPending(null)}
        destructive
        loading={cancelling || deleting}
        title={
          pending
            ? `${pending.kind === 'cancel' ? 'Cancel' : 'Delete'} ${pending.ride.title}?`
            : ''
        }
        description={
          pending?.kind === 'cancel'
            ? 'The ride’s status changes to cancelled. The ride stays on record and can still be deleted later.'
            : 'The ride and its history are removed for good. This can’t be undone.'
        }
        confirmLabel={pending?.kind === 'cancel' ? 'Cancel ride' : 'Delete ride'}
        cancelLabel={pending?.kind === 'cancel' ? 'Keep ride' : undefined}
        onConfirm={confirmPending}
      />
    </div>
  )
}
