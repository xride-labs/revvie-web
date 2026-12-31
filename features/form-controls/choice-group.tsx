'use client'

import * as React from 'react'

import { cn } from '@/lib/utils'

/**
 * Two to four mutually exclusive form options drawn as the segmented control (01 §4.5) but
 * built on native radio inputs, so it reads as a radio group to screen readers and arrow keys
 * work. Shared by the event and expense forms; Tabs would announce these as tabs with no panels.
 */
export function ChoiceGroup<T extends string>({
  name,
  value,
  onChange,
  options,
  labelledBy,
  className,
}: {
  name: string
  value: T
  onChange: (value: T) => void
  options: { value: T; label: string }[]
  labelledBy?: string
  className?: string
}) {
  return (
    <div
      role="radiogroup"
      aria-labelledby={labelledBy}
      className={cn(
        'inline-flex w-full gap-0.5 rounded-md border border-border bg-surface p-0.5 sm:w-fit',
        className,
      )}
    >
      {options.map((o) => {
        const checked = o.value === value
        return (
          <label
            key={o.value}
            className={cn(
              'relative flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-[11px] px-4 font-display text-[13px] transition-colors duration-[160ms]',
              // From sm up the group is as wide as its labels, and equal shares of that width
              // would break the longer one onto two lines.
              'sm:whitespace-nowrap',
              'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand-primary',
              checked
                ? 'bg-brand-primary-fill font-bold text-text-on-accent'
                : 'font-semibold text-text-secondary hover:text-text-primary',
            )}
          >
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={checked}
              onChange={() => onChange(o.value)}
              className="sr-only"
            />
            {o.label}
          </label>
        )
      })}
    </div>
  )
}
