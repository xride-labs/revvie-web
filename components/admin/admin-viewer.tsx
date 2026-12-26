'use client'

import { createContext, useCallback, useContext, useMemo } from 'react'

import { isSuperAdmin } from '@/features/admin/access'
import { consumerHref } from '@/features/admin/consumer-url'

/**
 * The signed-in admin, resolved on the server by app/admin/layout.tsx (the real gate) and
 * handed to the client shell so pages can make role decisions without waiting for a second
 * session fetch.
 */
export interface AdminViewer {
  id: string
  name: string | null
  email: string | null
  image: string | null
  roles: string[]
}

interface AdminViewerValue extends AdminViewer {
  isSuperAdmin: boolean
}

const AdminViewerContext = createContext<AdminViewerValue | null>(null)
/** Consumer origin on the admin host, '' on the consumer host (features/admin/consumer-url). */
const ConsumerOriginContext = createContext('')

export function AdminViewerProvider({
  viewer,
  consumerOrigin = '',
  children,
}: {
  viewer: AdminViewer
  consumerOrigin?: string
  children: React.ReactNode
}) {
  const value = useMemo(
    () => ({ ...viewer, isSuperAdmin: isSuperAdmin(viewer.roles) }),
    [viewer],
  )
  return (
    <AdminViewerContext.Provider value={value}>
      <ConsumerOriginContext.Provider value={consumerOrigin}>
        {children}
      </ConsumerOriginContext.Provider>
    </AdminViewerContext.Provider>
  )
}

/**
 * Href builder for links from the admin console to consumer pages (/clubs/<id>, /rides/<id>,
 * /home...). Works outside the provider too (falls back to root-relative).
 */
export function useConsumerHref(): (path: string) => string {
  const origin = useContext(ConsumerOriginContext)
  return useCallback((path: string) => consumerHref(origin, path), [origin])
}

/** Throws outside the admin shell so a misplaced page fails loudly in development. */
export function useAdminViewer(): AdminViewerValue {
  const value = useContext(AdminViewerContext)
  if (!value) throw new Error('useAdminViewer must be used inside the admin shell')
  return value
}
