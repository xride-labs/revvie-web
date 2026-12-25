'use client'

import { useCallback, useEffect, useSyncExternalStore } from 'react'

import {
  DEFAULT_SCHEME,
  SCHEME_CHANGE_EVENT,
  SCHEME_STORAGE_KEY,
  applyScheme,
  readStoredScheme,
  schemeMode,
  writeStoredScheme,
  type SchemeId,
  type SchemeMode,
} from './schemes'

function subscribe(onChange: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === SCHEME_STORAGE_KEY) onChange()
  }
  window.addEventListener('storage', onStorage)
  window.addEventListener(SCHEME_CHANGE_EVENT, onChange)
  return () => {
    window.removeEventListener('storage', onStorage)
    window.removeEventListener(SCHEME_CHANGE_EVENT, onChange)
  }
}

/** The user's stored scheme choice (this browser only) and a setter that persists it. */
export function useColorScheme(): {
  scheme: SchemeId
  mode: SchemeMode
  setScheme: (id: SchemeId) => void
} {
  const scheme = useSyncExternalStore(subscribe, readStoredScheme, () => DEFAULT_SCHEME)
  const setScheme = useCallback((id: SchemeId) => writeStoredScheme(id), [])
  return { scheme, mode: schemeMode(scheme), setScheme }
}

/**
 * The scheme actually applied to <html> right now (`default` outside the console). Use this
 * for things that must match the page, e.g. the toast theme.
 */
export function useActiveSchemeMode(): SchemeMode {
  return useSyncExternalStore(
    (cb) => {
      const obs = new MutationObserver(cb)
      obs.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-mode'],
      })
      return () => obs.disconnect()
    },
    () => (document.documentElement.dataset.mode === 'light' ? 'light' : 'dark'),
    () => 'dark',
  )
}

/**
 * Applies the user's scheme to <html> while mounted and restores `default` on unmount.
 * Mount once inside the club console shell and the brand portal shell; nowhere else.
 */
export function useSchemeScope(): void {
  const { scheme } = useColorScheme()
  useEffect(() => {
    applyScheme(scheme)
  }, [scheme])
  useEffect(() => () => applyScheme(DEFAULT_SCHEME), [])
}
