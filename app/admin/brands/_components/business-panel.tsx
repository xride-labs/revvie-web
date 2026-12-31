'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowSquareOutIcon,
  CheckIcon,
  EyeIcon,
  PencilSimpleIcon,
  TrashIcon,
  XIcon,
} from '@phosphor-icons/react'

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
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
  RowActions,
  SearchInput,
  StatStrip,
  Toolbar,
  describeError,
  type RowAction,
} from '@/components/patterns'
import type { PendingBusiness } from '@/entities/admin/model'
import {
  useApproveBusinessSubmissionMutation,
  useDeleteBusinessMutation,
  useGetAllBusinessesQuery,
  useRejectBusinessSubmissionMutation,
} from '@/features/admin/api'
import {
  useGetAdminBusinessQuery,
  useUpdateAdminBusinessMutation,
} from '@/features/admin/api/moderation'
import { initials } from '@/shared/lib/initials'
import { useConsumerHref } from '@/components/admin/admin-viewer'

import {
  AdminTableCard,
  ClearFiltersButton,
  RowTitleButton,
} from '../../_components/admin-table-card'
import { NotesDialog } from '../../_components/notes-dialog'
import {
  BUSINESS_STATUS,
  PAGE_SIZE,
  firstFieldErrors,
  formatDate,
  humanize,
  statusStyle,
  totalOf,
} from '../../_lib/moderation'
import {
  businessFormFrom,
  businessUpdateFrom,
  type BusinessField,
  type BusinessForm,
  type FormErrors,
} from '../_lib/commerce-forms'
import { BusinessDetailSheet } from './business-detail-sheet'
import { BusinessEditDialog } from './business-edit-dialog'

const COLUMNS = 5
const STATUS_OPTIONS = ['SUBMITTED', 'APPROVED', 'REJECTED', 'PENDING'] as const

function BusinessTotals() {
  const all = useGetAllBusinessesQuery({ limit: 1 })
  const submitted = useGetAllBusinessesQuery({ limit: 1, status: 'SUBMITTED' })
  const approved = useGetAllBusinessesQuery({ limit: 1, status: 'APPROVED' })
  const rejected = useGetAllBusinessesQuery({ limit: 1, status: 'REJECTED' })
  return (
    <section aria-label="Business totals">
      <StatStrip
        items={[
          {
            key: 'all',
            label: 'Businesses',
            value: totalOf(all),
            loading: all.isLoading,
            qualifier: 'Including drafts',
          },
          {
            key: 'submitted',
            label: 'Awaiting review',
            value: totalOf(submitted),
            loading: submitted.isLoading,
          },
          {
            key: 'approved',
            label: 'Approved',
            value: totalOf(approved),
            loading: approved.isLoading,
          },
          {
            key: 'rejected',
            label: 'Rejected',
            value: totalOf(rejected),
            loading: rejected.isLoading,
          },
        ]}
      />
    </section>
  )
}

export function BusinessPanel({
  search,
  onSearchChange,
}: {
  search: string
  onSearchChange: (value: string) => void
}) {
  const router = useRouter()
  const toConsumer = useConsumerHref()
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState<string>('all')
  const [detail, setDetail] = useState<PendingBusiness | null>(null)
  const [editId, setEditId] = useState<string | null>(null)
  const [editKey, setEditKey] = useState(0)
  const [serverErrors, setServerErrors] = useState<
    FormErrors<BusinessField> | undefined
  >()
  const [rejecting, setRejecting] = useState<PendingBusiness | null>(null)
  const [toDelete, setToDelete] = useState<PendingBusiness | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const filters = useMemo(
    () => ({
      ...(search.trim() ? { search: search.trim() } : {}),
      ...(status !== 'all' ? { status } : {}),
    }),
    [search, status],
  )
  const filtered = Object.keys(filters).length > 0

  const list = useGetAllBusinessesQuery({ ...filters, page, limit: PAGE_SIZE })
  const editing = useGetAdminBusinessQuery(editId ?? '', { skip: !editId })
  // Not `data`: that keeps the last business while this one loads, and the form would be
  // filled with its values and save them over this one.
  const editTarget = editing.currentData
  const [approve] = useApproveBusinessSubmissionMutation()
  const [reject, { isLoading: rejectingBusy }] = useRejectBusinessSubmissionMutation()
  const [remove, { isLoading: deleting }] = useDeleteBusinessMutation()
  const [update, { isLoading: saving }] = useUpdateAdminBusinessMutation()

  const businesses = list.data?.items ?? []
  const current = detail ? (businesses.find((b) => b.id === detail.id) ?? detail) : null

  const doApprove = async (b: PendingBusiness) => {
    setBusyId(b.id)
    try {
      await approve(b.id).unwrap()
      setDetail((d) => (d && d.id === b.id ? { ...d, verification: 'APPROVED' } : d))
      toast.success(`Approved ${b.displayName}`)
    } catch (err) {
      toast.error('Couldn’t approve the business', {
        description: describeError(err).message,
      })
    } finally {
      setBusyId(null)
    }
  }

  const doReject = async (note: string) => {
    if (!rejecting) return
    try {
      await reject({ businessId: rejecting.id, notes: note || undefined }).unwrap()
      const id = rejecting.id
      setDetail((d) =>
        d && d.id === id
          ? { ...d, verification: 'REJECTED', verificationNotes: note || null }
          : d,
      )
      toast.success(`Rejected ${rejecting.displayName}`)
      setRejecting(null)
    } catch (err) {
      toast.error('Couldn’t reject the business', {
        description: describeError(err).message,
      })
    }
  }

  const doDelete = async () => {
    if (!toDelete) return
    try {
      await remove(toDelete.id).unwrap()
      if (detail?.id === toDelete.id) setDetail(null)
      toast.success(`Deleted ${toDelete.displayName}`)
      setToDelete(null)
    } catch (err) {
      toast.error('Couldn’t delete the business', {
        description: describeError(err).message,
      })
    }
  }

  const openEdit = (id: string) => {
    setServerErrors(undefined)
    setEditKey((k) => k + 1)
    setEditId(id)
  }

  const submitEdit = async (form: BusinessForm) => {
    if (!editTarget) return
    const data = businessUpdateFrom(form, businessFormFrom(editTarget))
    if (Object.keys(data).length === 0) {
      setEditId(null)
      return
    }
    setServerErrors(undefined)
    try {
      await update({ id: editTarget.id, data }).unwrap()
      toast.success(`Saved ${form.displayName.trim()}`)
      setEditId(null)
    } catch (err) {
      setServerErrors(firstFieldErrors(err) as FormErrors<BusinessField> | undefined)
      toast.error('Couldn’t save the business', {
        description: describeError(err).message,
      })
    }
  }

  const clearFilters = () => {
    onSearchChange('')
    setStatus('all')
    setPage(1)
  }

  return (
    <div className="flex flex-col gap-5">
      <BusinessTotals />
      <div>
        <Toolbar
          search={
            <SearchInput
              value={search}
              onValueChange={(v) => {
                onSearchChange(v)
                setPage(1)
              }}
              debounceMs={300}
              placeholder="Search name, slug or city"
              aria-label="Search businesses"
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
              <SelectTrigger className="w-48" aria-label="Filter by verification">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {STATUS_OPTIONS.map((s) => (
                  <SelectItem key={s} value={s}>
                    {BUSINESS_STATUS[s].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          }
        />
        <AdminTableCard
          label="Businesses"
          columns={COLUMNS}
          what="load businesses"
          loading={list.isLoading}
          fetching={list.isFetching}
          error={list.isError ? list.error : undefined}
          onRetry={() => void list.refetch()}
          isEmpty={businesses.length === 0}
          emptyTitle={
            filtered ? 'No businesses match these filters' : 'No businesses yet'
          }
          emptyDescription={filtered ? 'Try a different search or status.' : undefined}
          emptyAction={
            filtered ? <ClearFiltersButton onClick={clearFilters} /> : undefined
          }
          page={page}
          pageSize={PAGE_SIZE}
          total={list.data?.pagination.total}
          onPageChange={setPage}
          itemLabel="businesses"
          head={
            <TableRow>
              <TableHead>Business</TableHead>
              <TableHead className="hidden md:table-cell">Owner</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="hidden lg:table-cell">Created</TableHead>
              <TableHead className="w-12">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          }
        >
          {businesses.map((b) => {
            const st = statusStyle(BUSINESS_STATUS, b.verification)
            const awaiting = b.verification === 'SUBMITTED'
            const actions: RowAction[] = [
              { label: 'View details', icon: EyeIcon, onSelect: () => setDetail(b) },
              {
                label: 'Edit details',
                icon: PencilSimpleIcon,
                onSelect: () => openEdit(b.id),
              },
              {
                label: 'Open public page',
                icon: ArrowSquareOutIcon,
                onSelect: () => router.push(toConsumer(`/b/${b.id}`)),
              },
              ...(awaiting
                ? [
                    {
                      label: 'Approve',
                      icon: CheckIcon,
                      separated: true,
                      disabled: busyId === b.id,
                      onSelect: () => void doApprove(b),
                    },
                    {
                      label: 'Reject',
                      icon: XIcon,
                      destructive: true,
                      onSelect: () => setRejecting(b),
                    },
                  ]
                : []),
              {
                label: 'Delete business',
                icon: TrashIcon,
                destructive: true,
                separated: true,
                onSelect: () => setToDelete(b),
              },
            ]
            return (
              <TableRow key={b.id}>
                <TableCell primary>
                  <RowTitleButton
                    onClick={() => setDetail(b)}
                    title={b.displayName}
                    caption={
                      [b.categories?.map(humanize).join(', '), b.city]
                        .filter(Boolean)
                        .join(' · ') || `/${b.slug}`
                    }
                    leading={
                      <Avatar className="size-8 rounded-xs">
                        {b.logoUrl && (
                          <AvatarImage src={b.logoUrl} alt="" className="object-cover" />
                        )}
                        <AvatarFallback className="rounded-xs text-xs">
                          {initials(b.displayName)}
                        </AvatarFallback>
                      </Avatar>
                    }
                  />
                </TableCell>
                <TableCell className="hidden md:table-cell">
                  <span className="block max-w-[14rem] truncate text-text-primary">
                    {b.owner?.name || '—'}
                  </span>
                  <span className="block max-w-[14rem] truncate type-caption text-text-muted">
                    {b.owner?.email || ''}
                  </span>
                </TableCell>
                <TableCell>
                  <Badge tone={st.tone} size="sm">
                    {st.label}
                  </Badge>
                </TableCell>
                <TableCell className="hidden text-text-secondary tabular-nums lg:table-cell">
                  {formatDate(b.createdAt) ?? '—'}
                </TableCell>
                <TableCell className="text-right">
                  <RowActions actions={actions} label={`Actions for ${b.displayName}`} />
                </TableCell>
              </TableRow>
            )
          })}
        </AdminTableCard>
      </div>

      <BusinessDetailSheet
        business={current}
        onOpenChange={(o) => !o && setDetail(null)}
        onEdit={openEdit}
        onApprove={(b) => void doApprove(b)}
        onReject={setRejecting}
        busy={!!current && busyId === current.id}
      />

      {editId && editTarget && (
        <BusinessEditDialog
          key={editKey}
          open
          onOpenChange={(o) => !o && setEditId(null)}
          initial={businessFormFrom(editTarget)}
          saving={saving}
          serverErrors={serverErrors}
          onSubmit={(f) => void submitEdit(f)}
        />
      )}
      {editId && editing.isError && (
        <ConfirmDialog
          open
          onOpenChange={(o) => !o && setEditId(null)}
          title="Couldn’t load this business"
          description={describeError(editing.error).message}
          confirmLabel="Try again"
          onConfirm={() => void editing.refetch()}
          loading={editing.isFetching}
        />
      )}

      {rejecting && (
        <NotesDialog
          key={rejecting.id}
          open
          onOpenChange={(o) => !o && setRejecting(null)}
          title={`Reject ${rejecting.displayName}?`}
          description="The business stays hidden from discovery. The owner sees the note and can resubmit."
          noteLabel="Reason for the owner"
          maxLength={1000}
          confirmLabel="Reject business"
          destructive
          loading={rejectingBusy}
          onConfirm={(note) => void doReject(note)}
        />
      )}

      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        destructive
        loading={deleting}
        title={toDelete ? `Delete ${toDelete.displayName}?` : ''}
        description="The business profile is removed for good, along with its ad campaigns and discounts. This can’t be undone."
        confirmLabel="Delete business"
        onConfirm={doDelete}
      />
    </div>
  )
}
