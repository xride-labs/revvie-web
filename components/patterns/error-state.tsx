'use client'

import * as React from 'react'
import { ArrowCounterClockwiseIcon as RotateCcw } from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { CopyButton } from './copy-button'

/**
 * ErrorState (01 §4.8). "Couldn't <what>" + plain next step + Try again + copyable reference.
 * No 3D art (the `warning` asset is unlicensed), no icon disc.
 *
 * variant: screen (full page) | panel (inside a card / table, default) | inline | banner
 *          (one-line strip above content that stays visible)
 *
 *   <ErrorState what="load members" error={error} onRetry={refetch} retrying={isFetching} />
 */
export interface ErrorStateProps {
  /** Completes "Couldn't …": "load members", "save the club". Default "load this". */
  what?: string
  /** Overrides the whole title. */
  title?: React.ReactNode
  description?: React.ReactNode
  /** RTK / gateway / JS error. Its message is used when it is specific, and its id as reference. */
  error?: unknown
  onRetry?: () => unknown
  retrying?: boolean
  /** Reference id to show (error digest, Sentry event id, backend request id). Never invented. */
  reference?: string
  variant?: 'screen' | 'panel' | 'inline' | 'banner'
  /** Extra actions next to Try again (e.g. a link home). */
  actions?: React.ReactNode
  className?: string
}

/** Pulls a human message and a reference id out of whatever error shape we got. */
export function describeError(error: unknown): {
  message?: string
  reference?: string
  status?: number
} {
  if (!error || typeof error !== 'object') return {}
  const e = error as Record<string, unknown>
  const status = typeof e.status === 'number' ? e.status : undefined
  let message =
    typeof e.message === 'string' && e.message.trim() ? e.message : undefined
  // The API answers a rejected form with "Validation failed for body", which says nothing
  // to a reader. The first field's own message does.
  if (message?.startsWith('Validation failed')) {
    const fields = (e.fieldErrors ?? {}) as Record<string, string[]>
    const [name, texts] = Object.entries(fields)[0] ?? []
    if (name && texts?.[0]) {
      const label = name.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase()
      // `value` is the server's name for the body as a whole.
      message =
        name === 'value'
          ? texts[0]
          : `${label.charAt(0).toUpperCase()}${label.slice(1)}: ${texts[0]}`
    }
  }
  const reference =
    (typeof e.correlationId === 'string' && e.correlationId) ||
    (typeof e.digest === 'string' && e.digest) ||
    undefined
  return { message, reference, status }
}

export function ErrorState({
  what = 'load this',
  title,
  description,
  error,
  onRetry,
  retrying = false,
  reference,
  variant = 'panel',
  actions,
  className,
}: ErrorStateProps) {
  const info = describeError(error)
  const ref = reference ?? info.reference
  const offline = info.status === 0
  const body =
    description ??
    (offline
      ? 'Check your connection and try again.'
      : info.message && info.status && info.status < 500
        ? info.message
        : ref
          ? 'Check your connection and try again. If it keeps happening, the team can trace it with the reference below.'
          : 'Check your connection and try again. If it keeps happening, the service may be down for a moment.')
  const heading = title ?? `Couldn't ${what}`

  if (variant === 'banner') {
    return (
      <div
        role="alert"
        aria-live="polite"
        className={cn(
          'flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-error/25 bg-error-soft px-4 py-2.5',
          className,
        )}
      >
        <span aria-hidden className="size-2 shrink-0 rounded-full bg-error" />
        <p className="min-w-0 flex-1 type-body-dense text-text-primary">
          <span className="font-display font-bold">{heading}.</span>{' '}
          <span className="text-text-secondary">
            {typeof body === 'string' ? body : null}
          </span>
        </p>
        {onRetry && (
          <Button
            size="xs"
            variant="secondary"
            onClick={() => onRetry()}
            loading={retrying}
          >
            Try again
          </Button>
        )}
      </div>
    )
  }

  return (
    <div
      role="alert"
      aria-live="polite"
      className={cn(
        'flex flex-col items-center justify-center text-center',
        variant === 'screen' && 'min-h-[60vh] gap-5 px-6 py-16',
        variant === 'panel' &&
          'gap-4 rounded-lg border border-border bg-surface px-6 py-8',
        variant === 'inline' && 'gap-3 px-4 py-6',
        className,
      )}
    >
      <div className="flex max-w-md flex-col gap-1.5">
        {variant === 'screen' ? (
          <h1 className="type-display-sm text-text-primary">{heading}</h1>
        ) : (
          <h3 className="font-display text-lg leading-6 font-bold text-text-primary">
            {heading}
          </h3>
        )}
        <p className="type-body-dense text-text-secondary">{body}</p>
      </div>
      {(onRetry || actions) && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          {onRetry && (
            <Button
              size={variant === 'screen' ? 'default' : 'sm'}
              onClick={() => onRetry()}
              loading={retrying}
              loadingText="Trying again"
            >
              <RotateCcw aria-hidden />
              Try again
            </Button>
          )}
          {actions}
        </div>
      )}
      {ref && (
        <div className="flex items-center gap-1 type-caption text-text-muted">
          <span>
            Reference <span className="font-mono">{ref}</span>
          </span>
          <CopyButton value={ref} what="reference" />
        </div>
      )}
    </div>
  )
}
