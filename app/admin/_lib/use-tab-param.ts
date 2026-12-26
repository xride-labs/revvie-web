'use client'

import { useCallback } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'

/**
 * A linkable `?tab=` value restricted to `tabs`. The first tab is the default and is kept
 * out of the URL. Same behaviour as the Brands and Approvals pages.
 */
export function useTabParam<T extends string>(
  tabs: readonly T[],
): [T, (next: string) => void] {
  const router = useRouter()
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
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
    },
    [params, pathname, router, tabs],
  )

  return [tab, setTab]
}
