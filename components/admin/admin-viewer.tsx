'use client'

import { createContext, useContext, useMemo } from 'react'

import { isSuperAdmin } from '@/features/admin/access'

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

export function AdminViewerProvider({
  viewer,
  children,
}: {
  viewer: AdminViewer
  children: React.ReactNode
}) {
  const value = useMemo(
    () => ({ ...viewer, isSuperAdmin: isSuperAdmin(viewer.roles) }),
    [viewer],
  )
  return <AdminViewerContext.Provider value={value}>{children}</AdminViewerContext.Provider>
}

/** Throws outside the admin shell so a misplaced page fails loudly in development. */
export function useAdminViewer(): AdminViewerValue {
  const value = useContext(AdminViewerContext)
  if (!value) throw new Error('useAdminViewer must be used inside the admin shell')
  return value
}
