import * as React from 'react'

import { cn } from '@/lib/utils'

/**
 * Vertical timeline of real events (audit trails, request history). Dot colour carries state
 * only: neutral by default, live/warning/error/info/brand when it means something.
 */
export interface TimelineItem {
  id: string
  title: React.ReactNode
  description?: React.ReactNode
  /** Pre-formatted time, or a Date / ISO string (rendered with toLocaleString). */
  timestamp?: React.ReactNode | Date | string
  tone?: 'neutral' | 'brand' | 'live' | 'warning' | 'error' | 'info'
}

const DOT: Record<NonNullable<TimelineItem['tone']>, string> = {
  neutral: 'bg-text-muted',
  brand: 'bg-brand-primary',
  live: 'bg-live',
  warning: 'bg-warning',
  error: 'bg-error',
  info: 'bg-info',
}

function renderTime(t: TimelineItem['timestamp']) {
  if (t instanceof Date)
    return t.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
  if (
    typeof t === 'string' &&
    !Number.isNaN(Date.parse(t)) &&
    /\d{4}-\d{2}-\d{2}/.test(t)
  ) {
    return new Date(t).toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    })
  }
  return t
}

export function Timeline({
  items,
  className,
}: {
  items: TimelineItem[]
  className?: string
}) {
  return (
    <ol data-slot="timeline" className={cn('relative flex flex-col', className)}>
      {items.map((item, i) => (
        <li key={item.id} className="relative flex gap-3 pb-5 last:pb-0">
          {i < items.length - 1 && (
            <span
              aria-hidden
              className="absolute top-4 bottom-0 left-[3.5px] w-px bg-border"
            />
          )}
          <span
            aria-hidden
            className={cn(
              'mt-1.5 size-2 shrink-0 rounded-full',
              DOT[item.tone ?? 'neutral'],
            )}
          />
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="type-title-sm text-text-primary">{item.title}</p>
            {item.description && (
              <div className="type-body-dense text-text-secondary">
                {item.description}
              </div>
            )}
            {item.timestamp && (
              <p className="type-caption tabular-nums text-text-muted">
                {renderTime(item.timestamp)}
              </p>
            )}
          </div>
        </li>
      ))}
    </ol>
  )
}
