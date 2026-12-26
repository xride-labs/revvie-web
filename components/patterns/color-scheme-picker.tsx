'use client'

import * as React from 'react'
import { CheckIcon as Check } from '@phosphor-icons/react'

import { SCHEMES } from '@/lib/theme/schemes'
import { useColorScheme } from '@/lib/theme/use-color-scheme'
import { cn } from '@/lib/utils'

/**
 * Colour scheme picker for the signed-in club console and brand portal (owner decision 1).
 * Stored in this browser's localStorage only: it does not sync with the mobile app, and it
 * says so. Marketing, auth and admin pages always use the default scheme.
 */
export function ColorSchemePicker({ className }: { className?: string }) {
  const { scheme, setScheme } = useColorScheme()
  const groupId = React.useId()

  return (
    <fieldset className={cn('flex flex-col gap-3', className)}>
      <legend className="sr-only">Colour scheme</legend>
      <div
        role="radiogroup"
        aria-labelledby={`${groupId}-label`}
        className="grid grid-cols-2 gap-2 sm:grid-cols-3"
      >
        <span id={`${groupId}-label`} className="sr-only">
          Colour scheme
        </span>
        {SCHEMES.map((s) => {
          const selected = s.id === scheme
          return (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setScheme(s.id)}
              className={cn(
                'flex min-h-12 items-center gap-3 rounded-md border px-3 py-2 text-left transition-colors',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary',
                selected
                  ? 'border-brand-primary bg-brand-primary-soft'
                  : 'border-border bg-elevated hover:border-border-light',
              )}
            >
              <span
                aria-hidden
                className="relative flex h-7 w-10 shrink-0 overflow-hidden rounded-[8px] border border-border-light"
                style={{ background: s.swatch.canvas }}
              >
                <span
                  className="absolute inset-y-1.5 left-1.5 w-4 rounded-[3px]"
                  style={{ background: s.swatch.surface }}
                />
                <span
                  className="absolute right-1.5 bottom-1.5 size-2.5 rounded-full"
                  style={{ background: s.swatch.accent }}
                />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-display text-sm font-semibold text-text-primary">
                  {s.label}
                </span>
                <span className="block type-caption text-text-muted">
                  {s.mode === 'light' ? 'Light' : 'Dark'}
                </span>
              </span>
              {selected && (
                <Check className="size-4 shrink-0 text-brand-primary" aria-hidden />
              )}
            </button>
          )
        })}
      </div>
      <p className="type-caption text-text-muted">
        Saved in this browser only. It does not change the scheme in the Revvie app.
      </p>
    </fieldset>
  )
}
