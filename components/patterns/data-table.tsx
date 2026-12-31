'use client'

import * as React from 'react'
import {
  ArrowDownIcon as ArrowDown,
  ArrowUpIcon as ArrowUp,
  ArrowsDownUpIcon as ArrowUpDown,
  CaretLeftIcon as ChevronLeft,
  CaretRightIcon as ChevronRight,
  DotsThreeIcon as MoreHorizontal,
} from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { TableCell, TableHead, TableRow } from '@/components/ui/table'
import { cn } from '@/lib/utils'

/**
 * Helpers for the dense table (components/ui/table.tsx). Compose them; there is no
 * all-in-one DataTable on purpose (every admin list has different columns and actions).
 */

export type SortDirection = 'asc' | 'desc'
export interface SortState<K extends string = string> {
  key: K
  direction: SortDirection
}

/** Header cell that toggles sorting. Only use for columns the API (or the loaded set) can sort. */
export function SortableTableHead<K extends string>({
  label,
  sortKey,
  sort,
  onSortChange,
  numeric,
  className,
}: {
  label: React.ReactNode
  sortKey: K
  sort: SortState<K> | null
  onSortChange: (next: SortState<K>) => void
  numeric?: boolean
  className?: string
}) {
  const active = sort?.key === sortKey
  const dir = active ? sort!.direction : undefined
  const Icon = !active ? ArrowUpDown : dir === 'asc' ? ArrowUp : ArrowDown
  return (
    <TableHead
      numeric={numeric}
      aria-sort={active ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'}
      className={className}
    >
      <button
        type="button"
        onClick={() =>
          onSortChange({
            key: sortKey,
            direction: active && dir === 'asc' ? 'desc' : 'asc',
          })
        }
        className={cn(
          '-mx-1 inline-flex min-h-11 items-center gap-1 rounded-xs pointer-fine:min-h-9 px-1 uppercase transition-colors hover:text-text-primary focus-visible:outline-2 focus-visible:outline-brand-primary',
          active && 'text-text-primary',
          numeric && 'flex-row-reverse',
        )}
      >
        {label}
        <Icon className={cn('size-3.5', !active && 'opacity-60')} aria-hidden />
      </button>
    </TableHead>
  )
}

/**
 * Pagination footer with REAL totals from the API (`pagination.total`). Shows
 * "21–40 of 312 clubs". If the API gives no total, pass `total={undefined}` and `hasNext`.
 */
export function TablePagination({
  page,
  pageSize,
  total,
  hasNext,
  onPageChange,
  itemLabel = 'results',
  loading,
  className,
}: {
  /** 1-based */
  page: number
  pageSize: number
  total?: number
  hasNext?: boolean
  onPageChange: (page: number) => void
  itemLabel?: string
  loading?: boolean
  className?: string
}) {
  const totalPages =
    total !== undefined ? Math.max(1, Math.ceil(total / pageSize)) : undefined
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1
  const to = total !== undefined ? Math.min(page * pageSize, total) : page * pageSize
  const canNext = totalPages !== undefined ? page < totalPages : !!hasNext
  return (
    <div
      data-slot="table-pagination"
      className={cn(
        'flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-2.5',
        className,
      )}
    >
      <p className="type-caption tabular-nums text-text-secondary" aria-live="polite">
        {total !== undefined ? (
          <>
            {from.toLocaleString('en-IN')}–{to.toLocaleString('en-IN')} of{' '}
            <span className="text-text-primary">{total.toLocaleString('en-IN')}</span>{' '}
            {itemLabel}
          </>
        ) : (
          <>Page {page}</>
        )}
      </p>
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon-sm"
          className="text-text-primary"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1 || loading}
          aria-label="Previous page"
        >
          <ChevronLeft />
        </Button>
        {totalPages !== undefined && (
          <span className="min-w-16 text-center type-metric-sm text-text-secondary">
            {page} / {totalPages}
          </span>
        )}
        <Button
          variant="ghost"
          size="icon-sm"
          className="text-text-primary"
          onClick={() => onPageChange(page + 1)}
          disabled={!canNext || loading}
          aria-label="Next page"
        >
          <ChevronRight />
        </Button>
      </div>
    </div>
  )
}

export interface RowAction {
  label: string
  onSelect: () => void
  icon?: React.ComponentType<{ className?: string }>
  /** Red text; the handler should open a ConfirmDialog, never act immediately. */
  destructive?: boolean
  disabled?: boolean
  /** Draw a separator above this item. */
  separated?: boolean
}

/** Overflow menu for a row. `label` names the row for screen readers: "Actions for KTM Riders". */
export function RowActions({
  actions,
  label,
  align = 'end',
}: {
  actions: RowAction[]
  label: string
  align?: 'start' | 'end'
}) {
  if (actions.length === 0) return null
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          className="text-text-secondary"
          aria-label={label}
        >
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} className="min-w-44">
        {actions.map((a, i) => (
          <React.Fragment key={a.label}>
            {a.separated && i > 0 && <DropdownMenuSeparator />}
            <DropdownMenuItem
              variant={a.destructive ? 'destructive' : 'default'}
              disabled={a.disabled}
              onSelect={a.onSelect}
            >
              {a.icon && <a.icon />}
              {a.label}
            </DropdownMenuItem>
          </React.Fragment>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Skeleton rows that match the column count while a page loads. */
export function TableSkeletonRows({
  rows = 6,
  columns,
  columnClassNames,
}: {
  rows?: number
  columns: number
  /** Per column, so a table that hides columns on phones hides their placeholders too. */
  columnClassNames?: (string | undefined)[]
}) {
  return (
    <>
      {Array.from({ length: rows }, (_, r) => (
        <TableRow key={r} className="hover:bg-transparent">
          {Array.from({ length: columns }, (_, c) => (
            <TableCell key={c} className={columnClassNames?.[c]}>
              {/* Narrow on phones: full widths push a four-column table off the screen. */}
              <Skeleton
                className={cn('h-4 rounded-[8px]', c === 0 ? 'w-40 max-sm:w-24' : 'w-20 max-sm:w-10')}
              />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </>
  )
}

/** Full-width row for empty / error content inside a table body. */
export function TableMessageRow({
  colSpan,
  children,
}: {
  colSpan: number
  children: React.ReactNode
}) {
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell colSpan={colSpan} className="h-auto whitespace-normal p-0">
        {children}
      </TableCell>
    </TableRow>
  )
}
