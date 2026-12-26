'use client'

import * as React from 'react'
import { CaretDownIcon, PencilSimpleIcon, TrashIcon } from '@phosphor-icons/react'

import {
  ConfirmDialog,
  EmptyState,
  ErrorState,
  RowActions,
  SearchInput,
  TableMessageRow,
  TableSkeletonRows,
  Toolbar,
} from '@/components/patterns'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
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
import { toast } from '@/components/ui/sonner'
import {
  useDeleteExpenseMutation,
  useSettleExpenseSplitMutation,
} from '@/features/expenses/api'
import {
  EXPENSE_CATEGORIES,
  expenseCategoryLabel,
  formatPaise,
} from '@/features/expenses/money'
import type { Expense, ExpenseCategory } from '@/features/expenses/schemas'
import { formatShortDate } from '@/features/rides/format'
import { mutationErrorMessage } from '@/features/rides/errors'

import { periodLabel, recentPeriods, type Period } from './period'

const COLUMNS = 6

export function ExpenseList({
  query,
  period,
  onPeriodChange,
  category,
  onCategoryChange,
  onCreate,
  onEdit,
}: {
  query: {
    data?: Expense[]
    isLoading: boolean
    isFetching: boolean
    isError: boolean
    error?: unknown
    refetch: () => unknown
  }
  period: Period
  onPeriodChange: (p: Period) => void
  category: ExpenseCategory | 'ALL'
  onCategoryChange: (c: ExpenseCategory | 'ALL') => void
  onCreate: () => void
  onEdit: (expense: Expense) => void
}) {
  const [search, setSearch] = React.useState('')
  const [expanded, setExpanded] = React.useState<Set<string>>(new Set())
  const [deleting, setDeleting] = React.useState<Expense | null>(null)
  const [deleteExpense, { isLoading: isDeleting }] = useDeleteExpenseMutation()

  const all = query.data ?? []
  const q = search.trim().toLowerCase()
  // The API returns every expense for the period/category, so searching here is complete.
  const rows = q
    ? all.filter(
        (e) =>
          (e.description ?? '').toLowerCase().includes(q) ||
          expenseCategoryLabel(e.category).toLowerCase().includes(q),
      )
    : all
  const filtered = period !== 'all' || category !== 'ALL' || !!q

  const toggle = (id: string) =>
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const confirmDelete = async () => {
    if (!deleting) return
    try {
      await deleteExpense(deleting.id).unwrap()
      toast.success('Expense deleted')
      setDeleting(null)
    } catch (err) {
      toast.error(mutationErrorMessage(err, "Couldn't delete the expense. Try again."))
    }
  }

  return (
    <section aria-label="Your expenses">
      <Toolbar
        search={
          <SearchInput
            value={search}
            onValueChange={setSearch}
            placeholder="Search descriptions"
            aria-label="Search expenses"
          />
        }
        filters={
          <>
            <Select value={period} onValueChange={(v) => onPeriodChange(v as Period)}>
              <SelectTrigger className="w-44" aria-label="Month">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All time</SelectItem>
                {recentPeriods().map((p) => (
                  <SelectItem key={p} value={p}>
                    {periodLabel(p)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={category}
              onValueChange={(v) => onCategoryChange(v as ExpenseCategory | 'ALL')}
            >
              <SelectTrigger className="w-52" aria-label="Category">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All categories</SelectItem>
                {EXPENSE_CATEGORIES.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        }
      />

      {query.isError ? (
        <ErrorState
          what="load your expenses"
          error={query.error}
          onRetry={query.refetch}
          retrying={query.isFetching}
        />
      ) : !query.isLoading && all.length === 0 && !filtered ? (
        <EmptyState
          art="money-bag"
          title="No expenses logged"
          description="Log fuel, food or a stay from a ride, and split it with the riders who owe you a share."
          action={
            <Button size="sm" onClick={onCreate}>
              Log expense
            </Button>
          }
        />
      ) : (
        <Card padding="none" className="overflow-x-auto" aria-busy={query.isFetching}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Expense</TableHead>
                <TableHead>Split with</TableHead>
                <TableHead numeric>Amount</TableHead>
                <TableHead numeric>Your share</TableHead>
                <TableHead className="w-12">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {query.isLoading ? (
                <TableSkeletonRows rows={5} columns={COLUMNS} />
              ) : rows.length === 0 ? (
                <TableMessageRow colSpan={COLUMNS}>
                  <EmptyState
                    bare
                    title="No expenses match"
                    description="Try another month or category, or clear the search."
                  />
                </TableMessageRow>
              ) : (
                rows.map((e) => (
                  <ExpenseRows
                    key={e.id}
                    expense={e}
                    open={expanded.has(e.id)}
                    onToggle={() => toggle(e.id)}
                    onEdit={() => onEdit(e)}
                    onDelete={() => setDeleting(e)}
                  />
                ))
              )}
            </TableBody>
          </Table>
        </Card>
      )}

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        destructive
        title="Delete this expense?"
        description={
          deleting?.splits?.length
            ? `Its ${deleting.splits.length} ${deleting.splits.length === 1 ? 'split is' : 'splits are'} deleted too, including any still owed to you. This can't be undone.`
            : "This can't be undone."
        }
        confirmLabel="Delete expense"
        loading={isDeleting}
        onConfirm={confirmDelete}
      />
    </section>
  )
}

function ExpenseRows({
  expense,
  open,
  onToggle,
  onEdit,
  onDelete,
}: {
  expense: Expense
  open: boolean
  onToggle: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  const splits = expense.splits ?? []
  const othersOwe = splits.reduce((s, x) => s + x.amountPaise, 0)
  const settled = splits.filter((s) => s.status === 'SETTLED').length
  const detailId = `expense-${expense.id}-splits`
  const title = expense.description?.trim() || expenseCategoryLabel(expense.category)

  return (
    <>
      <TableRow>
        <TableCell className="whitespace-nowrap tabular-nums">
          {formatShortDate(expense.date)}
        </TableCell>
        <TableCell>
          <span className="block text-text-primary">{title}</span>
          <span className="block type-caption text-text-secondary">
            {expenseCategoryLabel(expense.category)}
          </span>
        </TableCell>
        <TableCell>
          {splits.length === 0 ? (
            <span className="text-text-muted">Just you</span>
          ) : (
            <Button
              variant="ghost"
              size="xs"
              className="-ml-3 text-text-primary"
              aria-expanded={open}
              aria-controls={detailId}
              onClick={onToggle}
            >
              {splits.length} {splits.length === 1 ? 'rider' : 'riders'}
              {settled > 0 && ` · ${settled} settled`}
              <CaretDownIcon
                aria-hidden
                className={
                  open ? 'rotate-180 transition-transform' : 'transition-transform'
                }
              />
            </Button>
          )}
        </TableCell>
        <TableCell numeric>
          {formatPaise(expense.amountPaise, expense.currency)}
        </TableCell>
        <TableCell numeric>
          {formatPaise(expense.amountPaise - othersOwe, expense.currency)}
        </TableCell>
        <TableCell>
          <RowActions
            label={`Actions for ${title}`}
            actions={[
              { label: 'Edit', icon: PencilSimpleIcon, onSelect: onEdit },
              {
                label: 'Delete',
                icon: TrashIcon,
                destructive: true,
                separated: true,
                onSelect: onDelete,
              },
            ]}
          />
        </TableCell>
      </TableRow>
      {open && splits.length > 0 && (
        <TableRow id={detailId} className="bg-elevated hover:bg-elevated">
          <TableCell colSpan={COLUMNS} className="whitespace-normal py-0">
            <SplitBreakdown expense={expense} />
          </TableCell>
        </TableRow>
      )}
    </>
  )
}

/** Who owes what on one expense; the payer can mark each share as received. */
function SplitBreakdown({ expense }: { expense: Expense }) {
  const [settle, { isLoading }] = useSettleExpenseSplitMutation()
  const [busy, setBusy] = React.useState<string | null>(null)
  const splits = expense.splits ?? []

  const markReceived = async (splitId: string, name: string) => {
    setBusy(splitId)
    try {
      await settle(splitId).unwrap()
      toast.success(`Marked ${name}'s share as received`)
    } catch (err) {
      toast.error(mutationErrorMessage(err, "Couldn't update the split."))
    } finally {
      setBusy(null)
    }
  }

  return (
    <ul className="divide-y divide-hairline" aria-label="Shares">
      {splits.map((s) => {
        const name = s.user?.name ?? 'Rider'
        return (
          <li
            key={s.id}
            className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 pl-2"
          >
            <span className="min-w-0 flex-1 type-body-dense text-text-primary">
              {name}
            </span>
            <span className="type-metric-sm text-text-primary">
              {formatPaise(s.amountPaise, expense.currency)}
            </span>
            {s.status === 'SETTLED' ? (
              <Badge tone="neutral" size="sm">
                Settled{s.settledAt ? ` ${formatShortDate(s.settledAt)}` : ''}
              </Badge>
            ) : (
              <Button
                size="xs"
                variant="secondary"
                loading={isLoading && busy === s.id}
                onClick={() => markReceived(s.id, name)}
              >
                Mark received<span className="sr-only"> from {name}</span>
              </Button>
            )}
          </li>
        )
      })}
    </ul>
  )
}
