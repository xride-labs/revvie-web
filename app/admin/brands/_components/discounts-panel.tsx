'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowSquareOutIcon,
  PencilSimpleIcon,
  StarIcon,
  TrashIcon,
} from '@phosphor-icons/react'

import { Badge } from '@/components/ui/badge'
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
import type { AdminDiscount } from '@/entities/admin/model'
import { useGetAdminDiscountsQuery } from '@/features/admin/api'
import {
  useRemoveAdminDiscountMutation,
  useUpdateAdminDiscountMutation,
} from '@/features/admin/api/moderation'
import { useConsumerHref } from '@/components/admin/admin-viewer'

import { AdminTableCard, ClearFiltersButton } from '../../_components/admin-table-card'
import { PAGE_SIZE, firstFieldErrors, formatDate } from '../../_lib/moderation'
import {
  discountFormFrom,
  discountUpdateFrom,
  discountValueLabel,
  type DiscountField,
  type DiscountForm,
  type FormErrors,
} from '../_lib/commerce-forms'
import { DiscountEditDialog } from './discount-edit-dialog'

const COLUMNS = 5

/** Featured total: the backend coerces `isFeatured=false` to true, so only ask for `true`. */
function DiscountTotals() {
  const all = useGetAdminDiscountsQuery({ limit: 1 })
  const featured = useGetAdminDiscountsQuery({ limit: 1, isFeatured: true })
  const total = (q: typeof all) => (q.isError ? null : q.data?.pagination.total)
  return (
    <section aria-label="Discount totals">
      <StatStrip
        items={[
          {
            key: 'all',
            label: 'Discounts',
            value: total(all),
            loading: all.isLoading,
            qualifier: 'Including expired',
          },
          {
            key: 'featured',
            label: 'Featured',
            value: total(featured),
            loading: featured.isLoading,
          },
        ]}
      />
    </section>
  )
}

function validity(d: AdminDiscount, now = Date.now()) {
  const from = new Date(d.validFrom).getTime()
  const until = new Date(d.validUntil).getTime()
  if (until < now)
    return { label: 'Expired', tone: 'neutral' as const, appearance: 'outline' as const }
  if (from > now)
    return { label: 'Scheduled', tone: 'info' as const, appearance: 'soft' as const }
  return { label: 'Active', tone: 'neutral' as const, appearance: 'soft' as const }
}

export function DiscountsPanel() {
  const router = useRouter()
  const toConsumer = useConsumerHref()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<{ key: number; discount: AdminDiscount } | null>(
    null,
  )
  const [serverErrors, setServerErrors] = useState<
    FormErrors<DiscountField> | undefined
  >()
  const [toDelete, setToDelete] = useState<AdminDiscount | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const filters = useMemo(
    () => (search.trim() ? { search: search.trim() } : {}),
    [search],
  )
  const filtered = Object.keys(filters).length > 0

  const list = useGetAdminDiscountsQuery({ ...filters, page, limit: PAGE_SIZE })
  const [update, { isLoading: saving }] = useUpdateAdminDiscountMutation()
  const [remove, { isLoading: deleting }] = useRemoveAdminDiscountMutation()
  const discounts = list.data?.items ?? []

  const toggleFeatured = async (d: AdminDiscount) => {
    setBusyId(d.id)
    try {
      await update({ id: d.id, data: { isFeatured: !d.isFeatured } }).unwrap()
      toast.success(
        d.isFeatured ? `${d.title} is no longer featured` : `${d.title} is now featured`,
      )
    } catch (err) {
      toast.error('Couldn’t change featuring', {
        description: describeError(err).message,
      })
    } finally {
      setBusyId(null)
    }
  }

  const submitEdit = async (form: DiscountForm) => {
    if (!editing) return
    const data = discountUpdateFrom(form, discountFormFrom(editing.discount))
    if (Object.keys(data).length === 0) {
      setEditing(null)
      return
    }
    setServerErrors(undefined)
    try {
      await update({ id: editing.discount.id, data }).unwrap()
      toast.success(`Saved ${form.title.trim()}`)
      setEditing(null)
    } catch (err) {
      setServerErrors(firstFieldErrors(err) as FormErrors<DiscountField> | undefined)
      toast.error('Couldn’t save the discount', {
        description: describeError(err).message,
      })
    }
  }

  const doDelete = async () => {
    if (!toDelete) return
    try {
      await remove(toDelete.id).unwrap()
      toast.success(`Deleted ${toDelete.title}`)
      setToDelete(null)
    } catch (err) {
      toast.error('Couldn’t delete the discount', {
        description: describeError(err).message,
      })
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <DiscountTotals />
      <div>
        <Toolbar
          search={
            <SearchInput
              value={search}
              onValueChange={(v) => {
                setSearch(v)
                setPage(1)
              }}
              debounceMs={300}
              placeholder="Search title or code"
              aria-label="Search discounts"
            />
          }
        />
        <AdminTableCard
          label="Discounts"
          columns={COLUMNS}
          what="load discounts"
          loading={list.isLoading}
          fetching={list.isFetching}
          error={list.isError ? list.error : undefined}
          onRetry={() => void list.refetch()}
          isEmpty={discounts.length === 0}
          emptyTitle={filtered ? 'No discounts match this search' : 'No discounts yet'}
          emptyDescription={
            filtered ? undefined : 'Businesses add discounts from the brand portal.'
          }
          emptyAction={
            filtered ? (
              <ClearFiltersButton
                onClick={() => {
                  setSearch('')
                  setPage(1)
                }}
              />
            ) : undefined
          }
          page={page}
          pageSize={PAGE_SIZE}
          total={list.data?.pagination.total}
          onPageChange={setPage}
          itemLabel="discounts"
          head={
            <TableRow>
              <TableHead>Discount</TableHead>
              <TableHead className="hidden sm:table-cell">Value</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="hidden lg:table-cell">Valid</TableHead>
              <TableHead className="w-12">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          }
        >
          {discounts.map((d) => {
            const v = validity(d)
            const actions: RowAction[] = [
              {
                label: 'Edit',
                icon: PencilSimpleIcon,
                onSelect: () => {
                  setServerErrors(undefined)
                  setEditing({ key: Date.now(), discount: d })
                },
              },
              {
                label: d.isFeatured ? 'Stop featuring' : 'Feature',
                icon: StarIcon,
                disabled: busyId === d.id,
                onSelect: () => void toggleFeatured(d),
              },
              {
                label: 'Open business page',
                icon: ArrowSquareOutIcon,
                onSelect: () => router.push(toConsumer(`/b/${d.businessId}`)),
              },
              {
                label: 'Delete discount',
                icon: TrashIcon,
                destructive: true,
                separated: true,
                onSelect: () => setToDelete(d),
              },
            ]
            return (
              <TableRow key={d.id}>
                <TableCell primary>
                  <span className="block max-w-[16rem] truncate type-title-sm text-text-primary">
                    {d.title}
                  </span>
                  <span className="block max-w-[16rem] truncate type-caption text-text-muted">
                    {[d.business?.displayName, d.code].filter(Boolean).join(' · ') || '—'}
                  </span>
                </TableCell>
                <TableCell className="hidden tabular-nums text-text-secondary sm:table-cell">
                  {discountValueLabel(d)}
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    <Badge tone={v.tone} appearance={v.appearance} size="sm">
                      {v.label}
                    </Badge>
                    {d.isFeatured && (
                      <Badge tone="neutral" appearance="outline" size="sm">
                        Featured
                      </Badge>
                    )}
                  </div>
                </TableCell>
                <TableCell className="hidden text-text-secondary tabular-nums lg:table-cell">
                  {formatDate(d.validFrom) ?? '—'} to {formatDate(d.validUntil) ?? '—'}
                </TableCell>
                <TableCell className="text-right">
                  <RowActions actions={actions} label={`Actions for ${d.title}`} />
                </TableCell>
              </TableRow>
            )
          })}
        </AdminTableCard>
      </div>

      {editing && (
        <DiscountEditDialog
          key={editing.key}
          open
          onOpenChange={(o) => !o && setEditing(null)}
          businessName={editing.discount.business?.displayName ?? 'Discount'}
          initial={discountFormFrom(editing.discount)}
          saving={saving}
          serverErrors={serverErrors}
          onSubmit={(f) => void submitEdit(f)}
        />
      )}

      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        destructive
        loading={deleting}
        title={toDelete ? `Delete ${toDelete.title}?` : ''}
        description="The discount is removed for good and riders can no longer use it. This can’t be undone."
        confirmLabel="Delete discount"
        onConfirm={doDelete}
      />
    </div>
  )
}
