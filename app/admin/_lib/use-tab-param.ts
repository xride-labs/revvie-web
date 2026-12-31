'use client'

import { useCallback } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'

/**
 * A linkable `?tab=` value restricted to `tabs`. The first tab is the default and is kept
 * out of the URL. Same behaviour as the Brands and Approvals pages.
 */
export function useTabParam<T extends string>(
  tabs: readonly T[],
): [T, (next: string) => void] {
  const pathname = usePathname()
  const params = useSearchParams()
  const raw = params.get('tab')
  const tab = (tabs as readonly string[]).includes(raw ?? '') ? (raw as T) : tabs[0]

  const setTab = useCallback(
    (next: string) => {
      const q = new URLSearchParams(params.toString())
      if (next === tabs[0]) q.delete('tab')
      else q.set('tab', next)
      const qs = q.toString()
      // Only the address changes: router.replace would wait for a server round trip first.
      window.history.replaceState(null, '', qs ? `${pathname}?${qs}` : pathname)
    },
    [params, pathname, tabs],
  )

  return [tab, setTab]
}
