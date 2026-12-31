'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

import { ErrorState } from '@/components/patterns/error-state'
import { Logo } from '@/components/patterns/logo'
import { useLazyGetMyBusinessesQuery } from '@/features/business/api'
import { useLazyGetMyProfileQuery } from '@/features/user/api'
import {
  needsBusinessCheck,
  readNextFromLocation,
  resolvePostSignInPath,
} from '../login/_lib/routing'

/**
 * Post-sign-in hand-off (email code and the Google callback both land here). Reads the
 * session's roles and sends the person to their console: `?next=` when it is safe, else club
 * console, brand portal or admin console by role, and to the brand portal for anyone on a
 * business team. Riders go to /home, where the console shell shows the "Revvie for riders lives
 * in the app" screen. No session: back to /login.
 */
export default function ContinuePage() {
  const router = useRouter()
  const [fetchMe] = useLazyGetMyProfileQuery()
  const [fetchBusinesses] = useLazyGetMyBusinessesQuery()
  const [error, setError] = useState<unknown>(null)
  const [retrying, setRetrying] = useState(false)

  const route = useCallback(async () => {
    const next = readNextFromLocation()
    try {
      const { user } = await fetchMe().unwrap()
      const roles = user?.roles ?? []
      // A failed list is a retry, never "not on a team".
      if (needsBusinessCheck(roles, next) && (await fetchBusinesses().unwrap()).length > 0) {
        router.replace('/brand/dashboard')
        return
      }
      router.replace(resolvePostSignInPath(roles, next))
    } catch (caught) {
      const status = (caught as { status?: unknown } | null)?.status
      if (status === 401 || status === 403) {
        router.replace(next ? `/login?next=${encodeURIComponent(next)}` : '/login')
        return
      }
      setError(caught)
    } finally {
      setRetrying(false)
    }
  }, [fetchMe, fetchBusinesses, router])

  useEffect(() => {
    // Runs the async hand-off once on mount; state is only set after the request settles.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void route()
  }, [route])

  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <header className="flex h-16 items-center border-b border-border px-4 sm:px-6">
        <Logo href="/" />
      </header>
      <main id="main" className="flex flex-1 items-center justify-center px-4 py-12">
        {error ? (
          <ErrorState
            variant="panel"
            what="open your console"
            error={error}
            retrying={retrying}
            onRetry={() => {
              setRetrying(true)
              setError(null)
              void route()
            }}
            className="w-full max-w-md"
          />
        ) : (
          <p role="status" aria-live="polite" className="type-body text-text-secondary">
            Opening your console…
          </p>
        )}
      </main>
    </div>
  )
}
