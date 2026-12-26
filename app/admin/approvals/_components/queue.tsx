'use client'

import * as React from 'react'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState, ErrorState } from '@/components/patterns'

/**
 * One approval queue: a single card with a header line (what is shown, bulk approve) and the
 * items separated by hairlines. Loading, error and empty states are built in.
 */
export function Queue({
  label,
  loading,
  fetching,
  error,
  onRetry,
  what,
  count,
  total,
  capNote,
  emptyTitle,
  emptyDescription,
  bulkLabel,
  onBulk,
  bulkDisabled,
  children,
}: {
  label: string
  loading: boolean
  fetching?: boolean
  error?: unknown
  onRetry?: () => void
  what: string
  /** Items on screen. */
  count: number
  /** Real total when the API gives one (else the count is the total). */
  total?: number
  /** Shown when the API caps the queue below the real number. */
  capNote?: string
  emptyTitle: string
  emptyDescription?: string
  bulkLabel?: string
  onBulk?: () => void
  bulkDisabled?: boolean
  children: React.ReactNode
}) {
  return (
    <Card
      padding="none"
      className="gap-0 overflow-hidden"
      aria-busy={fetching || undefined}
    >
      {loading ? (
        <div
          className="flex flex-col divide-y divide-hairline"
          role="status"
          aria-label={`Loading ${label}`}
        >
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="flex items-center gap-3 p-4">
              <Skeleton className="size-10 rounded-sm" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-48 rounded-[8px]" />
                <Skeleton className="h-3 w-32 rounded-[6px]" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <ErrorState
          variant="panel"
          what={what}
          error={error}
          onRetry={onRetry}
          retrying={fetching}
        />
      ) : count === 0 ? (
        <EmptyState bare title={emptyTitle} description={emptyDescription} />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
            <p
              className="type-caption tabular-nums text-text-secondary"
              aria-live="polite"
            >
              {total !== undefined && total > count
                ? `Showing ${count.toLocaleString('en-IN')} of ${total.toLocaleString('en-IN')}`
                : `${count.toLocaleString('en-IN')} waiting`}
              {capNote && <span className="text-text-muted"> · {capNote}</span>}
            </p>
            {bulkLabel && onBulk && (
              <Button size="sm" onClick={onBulk} disabled={bulkDisabled}>
                {bulkLabel}
              </Button>
            )}
          </div>
          <ul aria-label={label} className="flex flex-col divide-y divide-hairline">
            {children}
          </ul>
        </>
      )}
    </Card>
  )
}

/** One queue item: leading visual, text block, actions on the right (stacked on phones). */
export function QueueItem({
  leading,
  title,
  meta,
  children,
  actions,
}: {
  leading?: React.ReactNode
  title: React.ReactNode
  meta?: React.ReactNode
  children?: React.ReactNode
  actions: React.ReactNode
}) {
  return (
    <li className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start">
      <div className="flex min-w-0 flex-1 gap-3">
        {leading}
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="type-title-sm text-text-primary">{title}</span>
          {meta && <span className="type-caption text-text-secondary">{meta}</span>}
          {children}
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
        {actions}
      </div>
    </li>
  )
}
