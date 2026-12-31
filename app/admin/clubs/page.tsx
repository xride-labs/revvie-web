'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowSquareOutIcon,
  EyeIcon,
  SealCheckIcon,
  SealIcon,
  StarIcon,
  TrashIcon,
} from '@phosphor-icons/react'

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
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
import { BulkActionBar } from '@/components/bulk-action-bar'
import { ExportCsvButton } from '@/components/admin/export-csv-button'
import { useBulkSelection } from '@/hooks/use-bulk-selection'
import {
  useDeleteClubMutation,
  useGetClubsQuery,
  useLazyGetClubsQuery,
} from '@/features/admin/api'
import {
  useModerationBulkActionMutation,
  useSetClubFeaturedMutation,
  useSetClubVerifiedMutation,
  type AdminClubRow,
} from '@/features/admin/api/moderation'
import { EXPORT_PAGE_SIZE, type CsvColumn } from '@/features/admin/csv-export'
import { initials } from '@/shared/lib/initials'

import {
  AdminTableCard,
  ClearFiltersButton,
  RowTitleButton,
} from '../_components/admin-table-card'
import { PAGE_SIZE, formatDate, plural, totalOf } from '../_lib/moderation'
import { useUrlSearch } from '../_lib/use-url-search'
import { useConsumerHref } from '@/components/admin/admin-viewer'
import { ClubDetailSheet } from './_components/club-detail-sheet'

type VerifiedFilter = 'all' | 'verified' | 'unverified'

const COLUMNS = 7

const CLUB_CSV_COLUMNS: CsvColumn<AdminClubRow>[] = [
  { header: 'Club ID', value: (c) => c.id },
  { header: 'Name', value: (c) => c.name },
  { header: 'Owner', value: (c) => c.owner?.name },
  { header: 'Owner ID', value: (c) => c.owner?.id },
  { header: 'Location', value: (c) => c.location },
  { header: 'Members', value: (c) => c._count?.members ?? c.memberCount },
  { header: 'Verified', value: (c) => (c.verified ? 'yes' : 'no') },
  { header: 'Featured', value: (c) => (c.isFeatured ? 'yes' : 'no') },
  { header: 'Public', value: (c) => (c.isPublic ? 'yes' : 'no') },
  { header: 'Created', value: (c) => c.createdAt },
]

function ClubTotals() {
  const all = useGetClubsQuery({ limit: 1 })
  const verified = useGetClubsQuery({ limit: 1, verified: true })
  const unverified = useGetClubsQuery({ limit: 1, verified: false })
  return (
    <section aria-label="Club totals">
      <StatStrip
        items={[
          {
            key: 'all',
            label: 'Clubs',
            value: totalOf(all),
            loading: all.isLoading,
            qualifier: 'All clubs',
          },
          {
            key: 'verified',
            label: 'Verified',
            value: totalOf(verified),
            loading: verified.isLoading,
          },
          {
            key: 'unverified',
            label: 'Not verified',
            value: totalOf(unverified),
            loading: unverified.isLoading,
            qualifier: 'Also in Approvals',
          },
        ]}
      />
    </section>
  )
}

export default function AdminClubsPage() {
  const toConsumer = useConsumerHref()
  const router = useRouter()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useUrlSearch(() => setPage(1))
  const [verified, setVerified] = useState<VerifiedFilter>('all')
  const [detail, setDetail] = useState<AdminClubRow | null>(null)
  const [toDelete, setToDelete] = useState<AdminClubRow | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const sel = useBulkSelection()
  const [bulkBusy, setBulkBusy] = useState<string | null>(null)

  const filters = useMemo(
    () => ({
      ...(search.trim() ? { search: search.trim() } : {}),
      ...(verified !== 'all' ? { verified: verified === 'verified' } : {}),
    }),
    [search, verified],
  )
  const filtered = Object.keys(filters).length > 0

  const list = useGetClubsQuery({ ...filters, page, limit: PAGE_SIZE })
  const [fetchClubs] = useLazyGetClubsQuery()
  const [setClubVerified] = useSetClubVerifiedMutation()
  const [setClubFeatured] = useSetClubFeaturedMutation()
  const [deleteClub, { isLoading: deleting }] = useDeleteClubMutation()
  const [bulkAction] = useModerationBulkActionMutation()

  const clubs = (list.data?.items ?? []) as AdminClubRow[]
  const pageIds = clubs.map((c) => c.id)
  const current = detail ? (clubs.find((c) => c.id === detail.id) ?? detail) : null

  const run = async (
    club: AdminClubRow,
    fn: () => Promise<unknown>,
    patch: Partial<AdminClubRow>,
    done: string,
    failed: string,
  ) => {
    setBusyId(club.id)
    try {
      await fn()
      toast.success(done)
      // Keep the open panel right even if the row leaves this page after the refetch.
      setDetail((d) => (d && d.id === club.id ? { ...d, ...patch } : d))
    } catch (err) {
      toast.error(failed, { description: describeError(err).message })
    } finally {
      setBusyId(null)
    }
  }

  const toggleVerified = (club: AdminClubRow) =>
    run(
      club,
      () => setClubVerified({ id: club.id, verified: !club.verified }).unwrap(),
      { verified: !club.verified },
      club.verified ? `Removed verification from ${club.name}` : `Verified ${club.name}`,
      'Couldn’t change verification',
    )

  const toggleFeatured = (club: AdminClubRow) =>
    run(
      club,
      () => setClubFeatured({ id: club.id, isFeatured: !club.isFeatured }).unwrap(),
      { isFeatured: !club.isFeatured },
      club.isFeatured
        ? `${club.name} is no longer featured`
        : `${club.name} is now featured`,
      'Couldn’t change featuring',
    )

  const confirmDelete = async () => {
    if (!toDelete) return
    try {
      await deleteClub(toDelete.id).unwrap()
      toast.success(`Deleted ${toDelete.name}`)
      sel.set(toDelete.id, false)
      if (detail?.id === toDelete.id) setDetail(null)
      setToDelete(null)
    } catch (err) {
      toast.error('Couldn’t delete the club', { description: describeError(err).message })
    }
  }

  const bulkVerify = async () => {
    const ids = sel.selectedIds
    if (ids.length === 0) return
    setBulkBusy('verify')
    try {
      const result = await bulkAction({ module: 'clubs', action: 'verify', ids }).unwrap()
      toast.success(`Verified ${plural(result.processed, 'club')}`, {
        description:
          result.failed > 0 ? `${plural(result.failed, 'club')} failed.` : undefined,
      })
      sel.clear()
    } catch (err) {
      toast.error('Couldn’t verify the selected clubs', {
        description: describeError(err).message,
      })
    } finally {
      setBulkBusy(null)
    }
  }

  const clearFilters = () => {
    setSearch('')
    setVerified('all')
    setPage(1)
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Clubs"
        description="Every club on Revvie. Verify clubs, choose which ones are featured in discovery, or remove a club."
        actions={
          <ExportCsvButton
            what="clubs"
            columns={CLUB_CSV_COLUMNS}
            fetchPage={async (p) => {
              const res = await fetchClubs({
                ...filters,
                page: p,
                limit: EXPORT_PAGE_SIZE,
              }).unwrap()
              return { ...res, items: res.items as AdminClubRow[] }
            }}
            disabled={list.isError}
          />
        }
      />

      <ClubTotals />

      <div>
        <Toolbar
          search={
            <SearchInput
              value={search}
              onValueChange={setSearch}
              debounceMs={300}
              placeholder="Search name, description or location"
              aria-label="Search clubs"
            />
          }
          filters={
            <Select
              value={verified}
              onValueChange={(v) => {
                setVerified(v as VerifiedFilter)
                setPage(1)
              }}
            >
              <SelectTrigger className="w-44" aria-label="Filter by verification">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All clubs</SelectItem>
                <SelectItem value="verified">Verified</SelectItem>
                <SelectItem value="unverified">Not verified</SelectItem>
              </SelectContent>
            </Select>
          }
        />

        <AdminTableCard
          label="Clubs"
          columns={COLUMNS}
          what="load clubs"
          loading={list.isLoading}
          fetching={list.isFetching}
          error={list.isError ? list.error : undefined}
          onRetry={() => void list.refetch()}
          isEmpty={clubs.length === 0}
          emptyTitle={filtered ? 'No clubs match these filters' : 'No clubs yet'}
          emptyDescription={
            filtered ? 'Try a different search or verification filter.' : undefined
          }
          emptyAction={
            filtered ? <ClearFiltersButton onClick={clearFilters} /> : undefined
          }
          page={page}
          pageSize={PAGE_SIZE}
          total={list.data?.pagination.total}
          onPageChange={setPage}
          itemLabel="clubs"
          head={
            <TableRow>
              <TableHead className="w-12">
                <Checkbox
                  checked={
                    sel.allSelected(pageIds)
                      ? true
                      : sel.someSelected(pageIds)
                        ? 'indeterminate'
                        : false
                  }
                  onCheckedChange={() => sel.toggleAll(pageIds)}
                  aria-label="Select all clubs on this page"
                  disabled={clubs.length === 0}
                />
              </TableHead>
              <TableHead>Club</TableHead>
              <TableHead className="hidden md:table-cell">Owner</TableHead>
              <TableHead numeric className="hidden sm:table-cell">
                Members
              </TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="hidden lg:table-cell">Created</TableHead>
              <TableHead className="w-12">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          }
        >
          {clubs.map((club) => {
            const selected = sel.isSelected(club.id)
            const actions: RowAction[] = [
              { label: 'View details', icon: EyeIcon, onSelect: () => setDetail(club) },
              {
                label: 'Open club page',
                icon: ArrowSquareOutIcon,
                onSelect: () => router.push(toConsumer(`/clubs/${club.id}`)),
              },
              {
                label: club.verified ? 'Remove verification' : 'Verify club',
                icon: club.verified ? SealIcon : SealCheckIcon,
                disabled: busyId === club.id,
                onSelect: () => void toggleVerified(club),
              },
              {
                label: club.isFeatured ? 'Stop featuring' : 'Feature in discovery',
                icon: StarIcon,
                disabled: busyId === club.id,
                onSelect: () => void toggleFeatured(club),
              },
              {
                label: 'Delete club',
                icon: TrashIcon,
                destructive: true,
                separated: true,
                onSelect: () => setToDelete(club),
              },
            ]
            return (
              <TableRow key={club.id} data-state={selected ? 'selected' : undefined}>
                <TableCell>
                  <Checkbox
                    checked={selected}
                    onCheckedChange={() => sel.toggle(club.id)}
                    aria-label={`Select ${club.name}`}
                  />
                </TableCell>
                <TableCell primary>
                  <RowTitleButton
                    onClick={() => setDetail(club)}
                    title={club.name}
                    caption={club.location || (club.isPublic ? 'Public' : 'Private')}
                    leading={
                      <Avatar className="size-8 max-sm:hidden">
                        {club.image && <AvatarImage src={club.image} alt="" />}
                        <AvatarFallback className="text-xs">
                          {initials(club.name)}
                        </AvatarFallback>
                      </Avatar>
                    }
                  />
                </TableCell>
                <TableCell className="hidden max-w-[12rem] truncate text-text-secondary md:table-cell">
                  {club.owner?.name || '—'}
                </TableCell>
                <TableCell numeric className="hidden sm:table-cell">
                  {(club._count?.members ?? club.memberCount).toLocaleString('en-IN')}
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    <Badge tone={club.verified ? 'brand' : 'neutral'} size="sm">
                      {club.verified ? 'Verified' : 'Not verified'}
                    </Badge>
                    {club.isFeatured && (
                      <Badge tone="neutral" appearance="outline" size="sm">
                        Featured
                      </Badge>
                    )}
                  </div>
                </TableCell>
                <TableCell className="hidden text-text-secondary tabular-nums lg:table-cell">
                  {formatDate(club.createdAt) ?? '—'}
                </TableCell>
                <TableCell className="text-right">
                  <RowActions actions={actions} label={`Actions for ${club.name}`} />
                </TableCell>
              </TableRow>
            )
          })}
        </AdminTableCard>
      </div>

      <BulkActionBar
        count={sel.count}
        busyKey={bulkBusy}
        onClear={sel.clear}
        actions={[
          {
            key: 'verify',
            label: 'Verify',
            icon: <SealCheckIcon size={18} aria-hidden />,
            onClick: bulkVerify,
          },
        ]}
      />

      <ClubDetailSheet
        club={current}
        onOpenChange={(o) => !o && setDetail(null)}
        onToggleVerified={(c) => void toggleVerified(c)}
        onToggleFeatured={(c) => void toggleFeatured(c)}
        busy={!!current && busyId === current.id}
      />

      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        destructive
        loading={deleting}
        title={toDelete ? `Delete ${toDelete.name}?` : ''}
        description="The club is removed for good, for its owner and every member. This can’t be undone."
        confirmLabel="Delete club"
        onConfirm={confirmDelete}
      />
    </div>
  )
}
