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
export async function signOutAndReset(to = '/', flash?: string): Promise<void> {
  try {
    await signOut()
  } catch {
    // Network error: the cookie may survive, but the reload still clears client state and
    // the destination re-checks the session.
  }
  // The reload takes every toast with it, so a parting message is kept for the next page.
  if (flash) {
    try {
      window.sessionStorage.setItem(FLASH_KEY, flash)
    } catch {
      // Storage blocked: the sign-out matters more than the message.
    }
  }
  window.location.assign(to)
}

const FLASH_KEY = 'revvie.flash'

/** The message left by `signOutAndReset`, once. */
export function takeFlash(): string | null {
  try {
    const message = window.sessionStorage.getItem(FLASH_KEY)
    if (message) window.sessionStorage.removeItem(FLASH_KEY)
    return message
  } catch {
    return null
  }
}
