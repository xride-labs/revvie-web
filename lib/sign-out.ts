'use client'

import { signOut } from '@/lib/auth-client'

/**
 * Sign out and leave with a full page load. A client-side push would keep the Redux store
 * and every RTK Query cache (my clubs, my businesses, viewerPermissions, admin lists) alive
 * for keepUnusedDataFor, and a different account signing in on the same tab could be served
 * the previous user's data. A hard navigation drops all of it.
 *
 * The navigation runs even when the sign-out request fails, so the user is never stuck.
 */
export async function signOutAndReset(to = '/'): Promise<void> {
  try {
    await signOut()
  } catch {
    // Network error: the cookie may survive, but the reload still clears client state and
    // the destination re-checks the session.
  }
  window.location.assign(to)
}
