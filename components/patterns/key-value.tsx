import * as React from 'react'

import { cn } from '@/lib/utils'
import { CopyButton } from './copy-button'

/**
 * Definition list for detail panels: label (type-label, muted) + value. Missing values show
 * "—". `copyable` adds a copy button for ids, emails, codes.
 */
export interface KeyValueItem {
  label: React.ReactNode
  value: React.ReactNode
  /** Raw string to copy (enables the copy button). */
  copyable?: string
  /** Render the value in mono (ids, hashes). */
  mono?: boolean
}

export function KeyValueList({
  items,
  columns = 1,
  className,
}: {
  items: KeyValueItem[]
  columns?: 1 | 2 | 3
  className?: string
}) {
  return (
    <dl
      data-slot="key-value"
      className={cn(
        'grid gap-x-6',
        columns === 2 && 'sm:grid-cols-2',
        columns === 3 && 'sm:grid-cols-2 lg:grid-cols-3',
        className,
      )}
    >
      {items.map((item, i) => {
        const empty = item.value === null || item.value === undefined || item.value === ''
        return (
          <div
            key={i}
            className="flex min-w-0 flex-col gap-1 border-b border-hairline py-3"
          >
            <dt className="type-label text-text-muted">{item.label}</dt>
            <dd
              className={cn(
                'flex min-w-0 items-center gap-1 type-body-dense break-words text-text-primary',
                item.mono && 'font-mono text-[13px]',
              )}
            >
              <span className="min-w-0 flex-1">{empty ? '—' : item.value}</span>
              {item.copyable && !empty && (
                <CopyButton value={item.copyable} what="value" />
              )}
            </dd>
          </div>
        )
      })}
    </dl>
  )
}
