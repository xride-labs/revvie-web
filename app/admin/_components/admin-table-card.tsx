'use client'

import * as React from 'react'

import { Card } from '@/components/ui/card'
import { Table, TableBody, TableHeader } from '@/components/ui/table'
import {
  EmptyState,
  ErrorState,
  TableMessageRow,
  TablePagination,
  TableSkeletonRows,
} from '@/components/patterns'

/**
 * One admin list: a single card holding the table, with the loading (skeleton rows), error
 * (inline ErrorState with retry) and empty (quiet EmptyState) rows, and pagination on the
 * API's real `pagination.total`. Used by every content moderation page.
 */
export function AdminTableCard({
  label,
  columns,
  head,
  loading,
  fetching,
  error,
  onRetry,
  what,
  isEmpty,
  emptyTitle,
  emptyDescription,
  emptyAction,
  children,
  page,
  pageSize,
  total,
  onPageChange,
  itemLabel,
}: {
  /** Accessible name of the table ("Clubs"). */
  label: string
  columns: number
  head: React.ReactNode
  loading: boolean
  fetching?: boolean
  error?: unknown
  onRetry?: () => void
  /** For the error title: "load clubs" → "Couldn't load clubs". */
  what: string
  isEmpty: boolean
  emptyTitle: string
  emptyDescription?: React.ReactNode
  emptyAction?: React.ReactNode
  children: React.ReactNode
  page?: number
  pageSize?: number
  total?: number
  onPageChange?: (page: number) => void
  itemLabel?: string
}) {
  return (
    <Card padding="none" className="gap-0 overflow-hidden">
      <div className="overflow-x-auto">
        <Table aria-label={label} aria-busy={fetching || undefined}>
          <TableHeader>{head}</TableHeader>
          <TableBody>
            {loading ? (
              <TableSkeletonRows rows={8} columns={columns} columnClassNames={headClasses(head)} />
            ) : error ? (
              <TableMessageRow colSpan={columns}>
                <ErrorState
                  variant="inline"
                  what={what}
                  error={error}
                  onRetry={onRetry}
                  retrying={fetching}
                />
              </TableMessageRow>
            ) : isEmpty ? (
              <TableMessageRow colSpan={columns}>
                <EmptyState
                  bare
                  title={emptyTitle}
                  description={emptyDescription}
                  action={emptyAction}
                />
              </TableMessageRow>
            ) : (
              children
            )}
          </TableBody>
        </Table>
      </div>
      {!error &&
        !loading &&
        page !== undefined &&
        pageSize &&
        onPageChange &&
        (total ?? 0) > 0 && (
          <TablePagination
            page={page}
            pageSize={pageSize}
            total={total}
            onPageChange={onPageChange}
            itemLabel={itemLabel}
            loading={fetching}
          />
        )}
    </Card>
  )
}

/** Each header cell's classes: a column hidden on phones has no placeholder there either. */
function headClasses(head: React.ReactNode) {
  if (!React.isValidElement<{ children?: React.ReactNode }>(head)) return undefined
  return React.Children.toArray(head.props.children).map((th) =>
    React.isValidElement<{ className?: string }>(th) ? th.props.className : undefined,
  )
}

/** "Clear filters" text button used inside filtered empty states. */
export function ClearFiltersButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="min-h-11 font-display text-sm font-semibold text-brand-primary-text underline-offset-4 hover:underline"
    >
      Clear filters
    </button>
  )
}

/** Primary cell: a button that opens the row's detail panel, title over a caption line. */
export function RowTitleButton({
  onClick,
  title,
  caption,
  leading,
}: {
  onClick: () => void
  title: React.ReactNode
  caption?: React.ReactNode
  leading?: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="-mx-1 flex min-h-11 max-w-full items-center gap-3 rounded-sm px-1 text-left focus-visible:outline-2 focus-visible:outline-brand-primary"
    >
      {leading}
      <span className="min-w-0">
        <span className="block max-w-[16rem] truncate type-title-sm text-text-primary">
          {title}
        </span>
        {caption && (
          <span className="block max-w-[16rem] truncate type-caption text-text-muted">
            {caption}
          </span>
        )}
      </span>
    </button>
  )
}
