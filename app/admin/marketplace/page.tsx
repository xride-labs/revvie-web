'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowCounterClockwiseIcon,
  ArrowSquareOutIcon,
  EyeIcon,
  EyeSlashIcon,
  TrashIcon,
} from '@phosphor-icons/react'

import { Badge } from '@/components/ui/badge'
import { Chip } from '@/components/ui/chip'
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
  useDeleteListingMutation,
  useGetListingsQuery,
  useLazyGetListingsQuery,
  useUpdateListingStatusMutation,
} from '@/features/admin/api'
import type { AdminListingRow } from '@/features/admin/api/moderation'
import { EXPORT_PAGE_SIZE, type CsvColumn } from '@/features/admin/csv-export'

import {
  AdminTableCard,
  ClearFiltersButton,
  RowTitleButton,
} from '../_components/admin-table-card'
import {
  LISTING_STATUS,
  PAGE_SIZE,
  formatDate,
  formatMoney,
  statusStyle,
  totalOf,
} from '../_lib/moderation'
import { useUrlSearch } from '../_lib/use-url-search'
import { ListingDetailSheet } from './_components/listing-detail-sheet'
import { useConsumerHref } from '@/components/admin/admin-viewer'

const COLUMNS = 6
const STATUS_OPTIONS = ['ACTIVE', 'SOLD', 'INACTIVE', 'DRAFT'] as const

const LISTING_CSV_COLUMNS: CsvColumn<AdminListingRow>[] = [
  { header: 'Listing ID', value: (l) => l.id },
  { header: 'Title', value: (l) => l.title },
  { header: 'Status', value: (l) => l.status },
  { header: 'Price', value: (l) => l.price },
  { header: 'Currency', value: (l) => l.currency },
  { header: 'Category', value: (l) => l.category },
  { header: 'Condition', value: (l) => l.condition },
  { header: 'Seller', value: (l) => l.seller?.name },
  { header: 'Seller ID', value: (l) => l.seller?.id },
  { header: 'Location', value: (l) => l.locationLabel },
  { header: 'Listed', value: (l) => l.createdAt },
]

function ListingTotals() {
  const all = useGetListingsQuery({ limit: 1 })
  const active = useGetListingsQuery({ limit: 1, status: 'ACTIVE' })
  const sold = useGetListingsQuery({ limit: 1, status: 'SOLD' })
  const hidden = useGetListingsQuery({ limit: 1, status: 'INACTIVE' })
  return (
    <section aria-label="Listing totals">
      <StatStrip
        items={[
          {
            key: 'all',
            label: 'Listings',
            value: totalOf(all),
            loading: all.isLoading,
            qualifier: 'All statuses',
          },
          {
            key: 'active',
            label: 'Active',
            value: totalOf(active),
            loading: active.isLoading,
          },
          { key: 'sold', label: 'Sold', value: totalOf(sold), loading: sold.isLoading },
          {
            key: 'hidden',
            label: 'Hidden',
            value: totalOf(hidden),
            loading: hidden.isLoading,
            qualifier: 'Taken off the marketplace',
          },
        ]}
      />
    </section>
  )
}

export default function AdminMarketplacePage() {
  const toConsumer = useConsumerHref()
  const router = useRouter()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useUrlSearch(() => setPage(1))
  const [status, setStatus] = useState<string>('all')
  const [missingLocation, setMissingLocation] = useState(false)
  const [detail, setDetail] = useState<AdminListingRow | null>(null)
  const [toDelete, setToDelete] = useState<AdminListingRow | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const filters = useMemo(
    () => ({
      ...(search.trim() ? { search: search.trim() } : {}),
      ...(status !== 'all' ? { status } : {}),
      ...(missingLocation ? { missingLocation: 'true' as const } : {}),
    }),
    [search, status, missingLocation],
  )
  const filtered = Object.keys(filters).length > 0

  const list = useGetListingsQuery({ ...filters, page, limit: PAGE_SIZE })
  const [fetchListings] = useLazyGetListingsQuery()
  const [updateStatus] = useUpdateListingStatusMutation()
  const [deleteListing, { isLoading: deleting }] = useDeleteListingMutation()

  const listings = (list.data?.items ?? []) as AdminListingRow[]
  const current = detail ? (listings.find((l) => l.id === detail.id) ?? detail) : null

  const setListingStatus = async (
    listing: AdminListingRow,
    next: 'ACTIVE' | 'INACTIVE',
  ) => {
    setBusyId(listing.id)
    try {
      await updateStatus({ listingId: listing.id, status: next }).unwrap()
      toast.success(
        next === 'INACTIVE' ? `Hid ${listing.title}` : `Restored ${listing.title}`,
      )
      setDetail((d) => (d && d.id === listing.id ? { ...d, status: next } : d))
    } catch (err) {
      toast.error('Couldn’t change the listing', {
        description: describeError(err).message,
      })
    } finally {
      setBusyId(null)
    }
  }

  const confirmDelete = async () => {
    if (!toDelete) return
    try {
      await deleteListing(toDelete.id).unwrap()
      if (detail?.id === toDelete.id) setDetail(null)
      toast.success(`Deleted ${toDelete.title}`)
      setToDelete(null)
    } catch (err) {
      toast.error('Couldn’t delete the listing', {
        description: describeError(err).message,
      })
    }
  }

  const clearFilters = () => {
    setSearch('')
    setStatus('all')
    setMissingLocation(false)
    setPage(1)
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Marketplace"
        description="Every listing riders have posted. Hide a listing to take it off the marketplace without deleting it, or remove it for good."
        actions={
          <ExportCsvButton
            what="listings"
            columns={LISTING_CSV_COLUMNS}
            fetchPage={async (p) => {
              const res = await fetchListings({
                ...filters,
                page: p,
                limit: EXPORT_PAGE_SIZE,
              }).unwrap()
              return { ...res, items: res.items as AdminListingRow[] }
            }}
            disabled={list.isError}
          />
        }
      />

      <ListingTotals />

      <div>
        <Toolbar
          search={
            <SearchInput
              value={search}
              onValueChange={setSearch}
              debounceMs={300}
              placeholder="Search title or description"
              aria-label="Search listings"
            />
          }
          filters={
            <>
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
                      {LISTING_STATUS[s].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Chip
                selected={missingLocation}
                onClick={() => {
                  setMissingLocation((on) => !on)
                  setPage(1)
                }}
              >
                Missing location
              </Chip>
            </>
          }
        />

        <AdminTableCard
          label="Listings"
          columns={COLUMNS}
          what="load listings"
          loading={list.isLoading}
          fetching={list.isFetching}
          error={list.isError ? list.error : undefined}
          onRetry={() => void list.refetch()}
          isEmpty={listings.length === 0}
          emptyTitle={filtered ? 'No listings match these filters' : 'No listings yet'}
          emptyDescription={filtered ? 'Try a different search or status.' : undefined}
          emptyAction={
            filtered ? <ClearFiltersButton onClick={clearFilters} /> : undefined
          }
          page={page}
          pageSize={PAGE_SIZE}
          total={list.data?.pagination.total}
          onPageChange={setPage}
          itemLabel="listings"
          head={
            <TableRow>
              <TableHead>Listing</TableHead>
              <TableHead className="hidden md:table-cell">Seller</TableHead>
              <TableHead numeric className="hidden sm:table-cell">
                Price
              </TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="hidden lg:table-cell">Listed</TableHead>
              <TableHead className="w-12">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          }
        >
          {listings.map((listing) => {
            const st = statusStyle(LISTING_STATUS, listing.status)
            const price = formatMoney(listing.price, listing.currency)
            const about = [listing.category, listing.condition].filter(Boolean).join(' · ')
            const actions: RowAction[] = [
              {
                label: 'View details',
                icon: EyeIcon,
                onSelect: () => setDetail(listing),
              },
              {
                label: 'Open listing',
                icon: ArrowSquareOutIcon,
                onSelect: () => router.push(toConsumer(`/marketplace/${listing.id}`)),
              },
              ...(listing.status === 'ACTIVE'
                ? [
                    {
                      label: 'Hide listing',
                      icon: EyeSlashIcon,
                      disabled: busyId === listing.id,
                      onSelect: () => void setListingStatus(listing, 'INACTIVE'),
                    },
                  ]
                : listing.status === 'INACTIVE'
                  ? [
                      {
                        label: 'Restore listing',
                        icon: ArrowCounterClockwiseIcon,
                        disabled: busyId === listing.id,
                        onSelect: () => void setListingStatus(listing, 'ACTIVE'),
                      },
                    ]
                  : []),
              {
                label: 'Delete listing',
                icon: TrashIcon,
                destructive: true,
                separated: true,
                onSelect: () => setToDelete(listing),
              },
            ]
            return (
              <TableRow key={listing.id}>
                <TableCell primary>
                  <RowTitleButton
                    onClick={() => setDetail(listing)}
                    title={listing.title}
                    // A phone has no room for a price column: it leads the caption there.
                    caption={
                      (price || about) && (
                        <>
                          {price && (
                            <span className="sm:hidden">
                              {price}
                              {about && ' · '}
                            </span>
                          )}
                          {about}
                        </>
                      )
                    }
                  />
                </TableCell>
                <TableCell className="hidden max-w-[12rem] truncate text-text-secondary md:table-cell">
                  {listing.seller?.name || '—'}
                </TableCell>
                <TableCell numeric className="hidden sm:table-cell">
                  {price ?? '—'}
                </TableCell>
                <TableCell>
                  <Badge tone={st.tone} size="sm">
                    {st.label}
                  </Badge>
                </TableCell>
                <TableCell className="hidden text-text-secondary tabular-nums lg:table-cell">
                  {formatDate(listing.createdAt) ?? '—'}
                </TableCell>
                <TableCell className="text-right">
                  <RowActions actions={actions} label={`Actions for ${listing.title}`} />
                </TableCell>
              </TableRow>
            )
          })}
        </AdminTableCard>
      </div>

      <ListingDetailSheet
        listing={current}
        onOpenChange={(o) => !o && setDetail(null)}
        onSetStatus={(l, s) => void setListingStatus(l, s)}
        busy={!!current && busyId === current.id}
      />

      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        destructive
        loading={deleting}
        title={toDelete ? `Delete ${toDelete.title}?` : ''}
        description="The listing is removed for good. To take it down but keep it, hide it instead."
        confirmLabel="Delete listing"
        onConfirm={confirmDelete}
      />
    </div>
  )
}
