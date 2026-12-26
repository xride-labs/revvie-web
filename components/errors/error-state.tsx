'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import * as Sentry from '@sentry/nextjs'

import { Button } from '@/components/ui/button'
import { ErrorState as ErrorPanel } from '@/components/patterns/error-state'

const isProd = process.env.NODE_ENV === 'production'

export interface RouteErrorStateProps {
  error: Error & { digest?: string }
  reset: () => void
  /** What failed, in the user's words: "this ride", "the admin console". */
  scope?: string
  /** Where the secondary action points. Defaults to the console home. */
  homeHref?: string
  homeLabel?: string
  className?: string
}

/**
 * Shared body for every `error.tsx` boundary. Reports to Sentry in production and shows the
 * reference the team can trace: the server digest, or the Sentry event id. Never invented.
 *
 * Route files stay one-liners so each segment gets its own boundary: an error in a club page
 * must not take out the nav shell around it.
 */
export function RouteErrorState({
  error,
  reset,
  scope = 'this page',
  homeHref = '/home',
  homeLabel = 'Go back',
  className,
}: RouteErrorStateProps) {
  const [eventId, setEventId] = useState<string | undefined>(undefined)

  useEffect(() => {
    if (isProd) {
      const id = Sentry.captureException(error)
      // Deferred so the boundary renders first; the id is only shown when Sentry returned one.
      queueMicrotask(() => setEventId(id || undefined))
    } else {
      console.error(error)
    }
  }, [error])

  return (
    <ErrorPanel
      variant="screen"
      what={`load ${scope}`}
      description={
        error.digest ?? eventId
          ? 'Something went wrong on our side. Try again; if it keeps happening, send us the reference below.'
          : 'Something went wrong on our side. Try again; if it keeps happening, write to us at hello@xride-labs.in.'
      }
      onRetry={reset}
      reference={error.digest ?? eventId}
      actions={
        <Button variant="secondary" asChild>
          <Link href={homeHref}>{homeLabel}</Link>
        </Button>
      }
      className={className}
    />
  )
}

/** @deprecated name kept for existing error.tsx files; same as RouteErrorState. */
export const ErrorState = RouteErrorState
export type ErrorStateProps = RouteErrorStateProps
