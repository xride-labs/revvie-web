'use client'

import * as React from 'react'
import { Button } from '@/components/ui/button'
import { CircleNotchIcon as Loader2, XIcon as X } from '@phosphor-icons/react'
import { cn } from '@/lib/utils'

export interface BulkAction {
  key: string
  label: string
  icon?: React.ReactNode
  variant?: 'default' | 'destructive' | 'outline' | 'secondary'
  onClick: () => void | Promise<void>
}

/**
 * Floating action bar that appears when ≥1 row is selected. Drop it at the
 * bottom of any management screen and feed it the selection count + actions.
 * `busyKey` disables the bar and spins the active action while a bulk call runs.
 */
export function BulkActionBar({
  count,
  actions,
  onClear,
  busyKey = null,
  className,
}: {
  count: number
  actions: BulkAction[]
  onClear: () => void
  busyKey?: string | null
  className?: string
}) {
  if (count === 0) return null
  const busy = busyKey !== null

  return (
    <div
      className={cn(
        'fixed bottom-6 left-1/2 z-50 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 animate-in fade-in slide-in-from-bottom-4 motion-reduce:animate-none',
        className,
      )}
    >
      <div
        role="region"
        aria-label="Bulk actions"
        // Wraps on a phone: scrolled sideways, Delete and Clear were off the screen.
        className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 rounded-lg border border-border bg-elevated px-4 py-2 shadow-floating"
      >
        <span className="whitespace-nowrap font-display text-sm font-semibold tabular-nums text-text-primary">
          {count} selected
        </span>
        <div aria-hidden className="hidden h-5 w-px shrink-0 bg-border sm:block" />
        {/* On a phone the actions take their own row, under the count and Clear. */}
        <div className="order-last flex w-full flex-wrap items-center justify-center gap-2 sm:order-none sm:w-auto">
          {actions.map((a) => (
            <Button
              key={a.key}
              size="sm"
              variant={a.variant ?? 'default'}
              disabled={busy}
              aria-busy={busyKey === a.key || undefined}
              onClick={a.onClick}
            >
              {busyKey === a.key ? <Loader2 className="size-4 animate-spin" /> : a.icon}
              <span>{a.label}</span>
            </Button>
          ))}
        </div>
        <Button
          size="icon-sm"
          variant="ghost"
          className="text-text-secondary"
          onClick={onClear}
          disabled={busy}
          aria-label="Clear selection"
        >
          <X className="size-4" />
        </Button>
      </div>
    </div>
  )
}
