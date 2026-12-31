'use client'

import * as React from 'react'

import {
  ErrorState,
  SectionHeader,
  TableMessageRow,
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
import { toast } from '@/components/ui/sonner'
import { useSettleExpenseSplitMutation } from '@/features/expenses/api'
import { expenseCategoryLabel, formatPaise } from '@/features/expenses/money'
import type { ExpenseSplit, ExpenseSplitsResponse } from '@/features/expenses/schemas'
import { formatShortDate } from '@/features/rides/format'
import { mutationErrorMessage } from '@/features/rides/errors'

/** On phones only the rider, the amount and the button fit; the rest moves under the name. */
const WIDE_ONLY = 'hidden sm:table-cell'
const COLUMN_CLASSES = [undefined, WIDE_ONLY, WIDE_ONLY, undefined, undefined]

/** Open splits first, newest first within each group. */
function sortSplits(list: ExpenseSplit[]): ExpenseSplit[] {
  return [...list].sort((a, b) => {
    if (a.status !== b.status) return a.status === 'PENDING' ? -1 : 1
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  })
}

function forWhat(split: ExpenseSplit): string {
  const e = split.expense
  if (!e) return 'Expense'
  return e.description?.trim() || expenseCategoryLabel(e.category)
}

export function SplitsPanel({
  query,
}: {
  query: {
    data?: ExpenseSplitsResponse
    isLoading: boolean
    isFetching: boolean
    isError: boolean
    error?: unknown
    refetch: () => unknown
  }
}) {
  const [settle] = useSettleExpenseSplitMutation()
  const [busy, setBusy] = React.useState<string | null>(null)

  if (query.isError) {
    return (
      <ErrorState what="load your splits" error={query.error} onRetry={query.refetch} retrying={query.isFetching} />
    )
  }

  const owedToMe = sortSplits(query.data?.owedToMe ?? [])
  const owedByMe = sortSplits(query.data?.owedByMe ?? [])

  const mark = async (split: ExpenseSplit, done: string) => {
    setBusy(split.id)
    try {
      await settle(split.id).unwrap()
      toast.success(done)
    } catch (err) {
      toast.error(mutationErrorMessage(err, "Couldn't update the split."))
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <SplitTable
        id="splits-owed-to-me"
        title="Riders who owe you"
        description="Shares of expenses you paid for. Mark each one when you get the money."
        personHeader="Rider"
        rows={owedToMe}
        loading={query.isLoading}
        empty="Nobody owes you anything."
        person={(s) => s.user?.name ?? 'Rider'}
        actionLabel="Mark received"
        busyId={busy}
        onAction={(s) =>
          mark(s, s.user?.name ? `Marked ${s.user.name}'s share as received` : 'Marked as received')
        }
      />
      <SplitTable
        id="splits-owed-by-me"
        title="You owe"
        description="Shares other riders logged for you. Mark them once you have paid."
        personHeader="Pay"
        rows={owedByMe}
        loading={query.isLoading}
        empty="You don't owe anyone."
        person={(s) => s.expense?.creator?.name ?? 'Rider'}
        actionLabel="Mark paid"
        busyId={busy}
        onAction={(s) => mark(s, 'Marked as paid')}
      />
    </div>
  )
}

function SplitTable({
  id,
  title,
  description,
  personHeader,
  rows,
  loading,
  empty,
  person,
  actionLabel,
  busyId,
  onAction,
}: {
  id: string
  title: string
  description: string
  personHeader: string
  rows: ExpenseSplit[]
  loading: boolean
  empty: string
  person: (s: ExpenseSplit) => string
  actionLabel: string
  busyId: string | null
  onAction: (s: ExpenseSplit) => void
}) {
  const open = rows.filter((r) => r.status === 'PENDING').reduce((s, r) => s + r.amountPaise, 0)
  return (
    <section aria-labelledby={id}>
      <SectionHeader
        id={id}
        title={title}
        description={description}
        action={
          !loading && open > 0 ? (
            <span className="type-metric-sm text-text-primary">{formatPaise(open)} open</span>
          ) : undefined
        }
      />
      <Card padding="none" className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{personHeader}</TableHead>
              <TableHead className={WIDE_ONLY}>For</TableHead>
              <TableHead className={WIDE_ONLY}>Logged</TableHead>
              <TableHead numeric>Amount</TableHead>
              <TableHead className="w-40 max-sm:w-auto">
                <span className="sr-only">Status</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableSkeletonRows rows={3} columns={5} columnClassNames={COLUMN_CLASSES} />
            ) : rows.length === 0 ? (
              <TableMessageRow colSpan={5}>
                <p className="px-4 py-5 type-body-dense text-text-muted">{empty}</p>
              </TableMessageRow>
            ) : (
              rows.map((s) => (
                <TableRow key={s.id}>
                  <TableCell primary className="text-text-primary">
                    <span className="block truncate">{person(s)}</span>
                    <span className="block type-caption text-text-secondary max-sm:whitespace-normal sm:hidden">
                      {forWhat(s)} · <span className="whitespace-nowrap">{formatShortDate(s.createdAt)}</span>
                    </span>
                  </TableCell>
                  <TableCell className={WIDE_ONLY}>{forWhat(s)}</TableCell>
                  <TableCell className={`whitespace-nowrap tabular-nums ${WIDE_ONLY}`}>
                    {formatShortDate(s.createdAt)}
                  </TableCell>
                  <TableCell numeric>{formatPaise(s.amountPaise, s.expense?.currency)}</TableCell>
                  <TableCell>
                    {s.status === 'SETTLED' ? (
                      <Badge tone="neutral" size="sm">
                        Settled{s.settledAt ? ` ${formatShortDate(s.settledAt)}` : ''}
                      </Badge>
                    ) : (
                      <Button
                        size="xs"
                        variant="secondary"
                        loading={busyId === s.id}
                        disabled={!!busyId && busyId !== s.id}
                        onClick={() => onAction(s)}
                      >
                        {actionLabel}
                        <span className="sr-only">
                          {' '}
                          {formatPaise(s.amountPaise)}, {person(s)}
                        </span>
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>
    </section>
  )
}
