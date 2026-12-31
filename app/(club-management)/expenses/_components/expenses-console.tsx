'use client'

import * as React from 'react'
import { PlusIcon } from '@phosphor-icons/react'

import { PageHeader, StatStrip } from '@/components/patterns'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useGetExpenseSplitsQuery, useGetExpensesQuery } from '@/features/expenses/api'
import { formatPaise } from '@/features/expenses/money'
import type { Expense, ExpenseCategory } from '@/features/expenses/schemas'

import { ExpenseDialog } from './expense-dialog'
import { ExpenseList } from './expense-list'
import { periodLabel, periodParams, type Period } from './period'
import { SplitsPanel } from './splits-panel'

export function ExpensesConsole() {
  const [tab, setTab] = React.useState<'expenses' | 'splits'>('expenses')
  const [period, setPeriod] = React.useState<Period>('all')
  const [category, setCategory] = React.useState<ExpenseCategory | 'ALL'>('ALL')
  const [dialog, setDialog] = React.useState<{ mode: 'create' } | { mode: 'edit'; expense: Expense } | null>(null)

  const expensesQuery = useGetExpensesQuery({
    ...periodParams(period),
    ...(category !== 'ALL' ? { category } : {}),
  })
  const splitsQuery = useGetExpenseSplitsQuery()

  // `data` still holds the last filter's rows until the new filter answers, which would put
  // one month's total under another month's name. `currentData` is only this filter's.
  const list = {
    ...expensesQuery,
    data: expensesQuery.currentData,
    isLoading:
      expensesQuery.isLoading ||
      (expensesQuery.isFetching && expensesQuery.currentData === undefined),
  }

  const expenses = list.data ?? []
  const spent = expenses.reduce((sum, e) => sum + e.amountPaise, 0)
  const pendingToMe = (splitsQuery.data?.owedToMe ?? []).filter((s) => s.status === 'PENDING')
  const pendingByMe = (splitsQuery.data?.owedByMe ?? []).filter((s) => s.status === 'PENDING')
  const owedToMe = pendingToMe.reduce((s, x) => s + x.amountPaise, 0)
  const owedByMe = pendingByMe.reduce((s, x) => s + x.amountPaise, 0)
  const pendingCount = pendingToMe.length + pendingByMe.length
  const ridersOwing = new Set(pendingToMe.map((s) => s.userId)).size

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        title="Expenses"
        description="Log what you spend on rides and split it with the riders who owe you a share. Amounts are in rupees."
        actions={
          <Button onClick={() => setDialog({ mode: 'create' })}>
            <PlusIcon aria-hidden />
            Log expense
          </Button>
        }
      />

      <StatStrip
        className="mb-6"
        items={[
          {
            label: 'You logged',
            value: expensesQuery.isError ? null : formatPaise(spent),
            qualifier: `${periodLabel(period)}${category !== 'ALL' ? ', filtered' : ''}`,
            loading: list.isLoading,
          },
          {
            label: 'Owed to you',
            value: splitsQuery.isError ? null : formatPaise(owedToMe),
            qualifier: ridersOwing
              ? `${ridersOwing} ${ridersOwing === 1 ? 'rider' : 'riders'}, not settled`
              : 'Nothing outstanding',
            loading: splitsQuery.isLoading,
          },
          {
            label: 'You owe',
            value: splitsQuery.isError ? null : formatPaise(owedByMe),
            qualifier: pendingByMe.length
              ? `${pendingByMe.length} ${pendingByMe.length === 1 ? 'split' : 'splits'}, not settled`
              : 'Nothing outstanding',
            loading: splitsQuery.isLoading,
          },
        ]}
      />

      <Tabs value={tab} onValueChange={(v) => setTab(v as 'expenses' | 'splits')}>
        <TabsList variant="line" className="mb-5">
          <TabsTrigger value="expenses">Your expenses</TabsTrigger>
          <TabsTrigger value="splits">
            Splits
            {pendingCount > 0 && (
              <span className="type-caption tabular-nums text-text-muted">({pendingCount} open)</span>
            )}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="expenses">
          <ExpenseList
            query={list}
            period={period}
            onPeriodChange={setPeriod}
            category={category}
            onCategoryChange={setCategory}
            onCreate={() => setDialog({ mode: 'create' })}
            onEdit={(expense) => setDialog({ mode: 'edit', expense })}
          />
        </TabsContent>
        <TabsContent value="splits">
          <SplitsPanel query={splitsQuery} />
        </TabsContent>
      </Tabs>

      <ExpenseDialog
        state={dialog}
        onOpenChange={(open) => {
          if (!open) setDialog(null)
        }}
      />
    </div>
  )
}
