'use client'

import { useState } from 'react'
import { useSearchParams } from 'next/navigation'

/**
 * Search text seeded from `?q=` (the admin header search links here with it) that also follows
 * a new `?q=` while the page is already open. `onChange` runs on either kind of change so the
 * page can reset to page 1.
 */
export function useUrlSearch(onChange?: () => void): [string, (value: string) => void] {
  const params = useSearchParams()
  const urlQ = params.get('q')
  const [search, setSearch] = useState(() => urlQ ?? '')
  const [prevUrlQ, setPrevUrlQ] = useState(urlQ)
  if (urlQ !== prevUrlQ) {
    setPrevUrlQ(urlQ)
    if (urlQ !== null) {
      setSearch(urlQ)
      onChange?.()
    }
  }
  const set = (value: string) => {
    setSearch(value)
    onChange?.()
  }
  return [search, set]
}
