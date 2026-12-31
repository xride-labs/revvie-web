import * as React from 'react'
import {
  ArrowDownRightIcon as ArrowDownRight,
  ArrowUpRightIcon as ArrowUpRight,
} from '@phosphor-icons/react/ssr'

import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

/**
 * Honest metrics (01 §4.12, owner decision 3).
 * - `value` must come from the API. null/undefined renders "—" (unknown), 0 renders 0.
 * - If the number is computed from the rows on screen (not a server total), pass
 *   `qualifier="On this page"` so it is never read as a platform total.
 * - Rows of 2-4 metrics: use <StatStrip> (one card, hairline separators), not one card per
 *   number.
 */
export interface StatCardProps {
  label: React.ReactNode
  value: number | string | null | undefined
  /** Unit after the value: "km", "riders". */
  unit?: React.ReactNode
  /** Scope caveat shown under the label, e.g. "On this page", "Last 30 days". */
  qualifier?: React.ReactNode
  /** Change vs the previous period, from the API. Positive = up. */
  delta?: { value: number; label?: React.ReactNode; format?: (v: number) => string }
  /** Number formatting (defaults to en-IN grouping). */
  format?: (v: number) => string
  loading?: boolean
  className?: string
}

const defaultFormat = (v: number) => v.toLocaleString('en-IN')

export function formatStatValue(
  value: number | string | null | undefined,
  format: (v: number) => string = defaultFormat,
): string {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'number') return Number.isFinite(value) ? format(value) : '—'
  return value
}

function StatBody({
  label,
  value,
  unit,
  qualifier,
  delta,
  format,
  loading,
}: StatCardProps) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <p className="type-label text-text-muted">{label}</p>
      {loading ? (
        <Skeleton className="h-[30px] w-20" />
      ) : (
        <p className="flex items-baseline gap-1.5">
          <span className="type-stat text-text-primary">
            {formatStatValue(value, format)}
          </span>
          {unit && value !== null && value !== undefined && (
            <span className="type-caption text-text-muted">{unit}</span>
          )}
        </p>
      )}
      {(qualifier || (delta && !loading)) && (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 type-caption">
          {delta && !loading && (
            <span
              className={cn(
                'inline-flex items-center gap-0.5 font-display font-semibold tabular-nums',
                delta.value > 0 && 'text-success-text',
                delta.value < 0 && 'text-error-text',
                delta.value === 0 && 'text-text-muted',
              )}
            >
              {delta.value > 0 ? (
                <ArrowUpRight className="size-3.5" aria-hidden />
              ) : delta.value < 0 ? (
                <ArrowDownRight className="size-3.5" aria-hidden />
              ) : null}
              {(delta.format ?? defaultFormat)(Math.abs(delta.value))}
              {delta.label && (
                <span className="font-sans font-normal text-text-muted">
                  {delta.label}
                </span>
              )}
            </span>
          )}
          {qualifier && <span className="text-text-muted">{qualifier}</span>}
        </div>
      )}
    </div>
  )
}

/** A single metric in its own card. Prefer StatStrip for rows. */
export function StatCard({ className, ...props }: StatCardProps) {
  return (
    <div
      data-slot="stat-card"
      className={cn('rounded-lg border border-border bg-surface p-4', className)}
    >
      <StatBody {...props} />
    </div>
  )
}

/** 2-4 metrics in one card, separated by hairlines; stacks to a 2-column grid on mobile. */
export function StatStrip({
  items,
  className,
}: {
  items: (StatCardProps & { key?: string })[]
  className?: string
}) {
  return (
    <div
      data-slot="stat-strip"
      className={cn('overflow-hidden rounded-lg border border-border bg-surface', className)}
    >
      {/* Every cell draws its top and left hairline; the outer ones are pulled out of view, so
          the separators are right at any column count. An odd last cell fills its row. */}
      <div
        className={cn(
          '-ml-px -mt-px grid grid-cols-2',
          items.length === 3 && 'md:grid-cols-3 max-md:[&>*:last-child]:col-span-2',
          items.length >= 4 && 'lg:grid-cols-4',
        )}
      >
        {items.map(({ key, ...item }, i) => (
          <div key={key ?? i} className="border-l border-t border-hairline p-4">
            <StatBody {...item} />
          </div>
        ))}
      </div>
    </div>
  )
}
