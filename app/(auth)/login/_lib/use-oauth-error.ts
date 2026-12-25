'use client'

import { useEffect, useState } from 'react'

import { getAuthErrorMessage } from '@/lib/auth-client'

/**
 * Reads the `?error=<code>` that Better Auth's OAuth callback appends when Google sign-in fails,
 * returns a readable message for an inline alert, and strips the params from the URL so a
 * refresh does not show it again. Reads `window.location` once (no Suspense boundary needed).
 */
export function useOAuthError(): [string | null, () => void] {
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const code = params.get('error')
    if (!code) return
    // Reading the URL once on mount is the point of this hook.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMessage(getAuthErrorMessage(code))
    params.delete('error')
    params.delete('error_description')
    const query = params.toString()
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${query ? `?${query}` : ''}`,
    )
  }, [])

  return [message, () => setMessage(null)]
}
