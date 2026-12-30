'use client'

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { useGetBusinessQuery, useGetMyBusinessesQuery } from '@/features/business/api'
import type { MyBusinessesResponse } from '@/features/business/schemas'
import { useTenantContext } from './tenant-context'

type MyBusiness = MyBusinessesResponse[number]

interface BusinessContextValue {
  business: MyBusiness | null
  businesses: MyBusiness[]
  loading: boolean
  /** Set when the list never loaded: not the same as having no business. */
  loadError: unknown
  reload: () => Promise<void>
  selectBusiness: (id: string) => void
  /** Legacy upper-cased viewer role (e.g. "OWNER"); null when none. */
  role: string | null
  /** Effective permission codes for the active business; [] when nothing is selected. */
  permissions: string[]
}

const BusinessContext = createContext<BusinessContextValue | null>(null)

/**
 * The active business survives reloads (this browser only). `?business=<id>` on any brand
 * URL selects that business first; the old `/business/:id` links redirect with it.
 */
export const ACTIVE_BUSINESS_STORAGE_KEY = 'revvie.brand.activeBusinessId'

function readPreferredBusinessId(): string | null {
  if (typeof window === 'undefined') return null
  try {
    const fromUrl = new URLSearchParams(window.location.search).get('business')
    return fromUrl || window.localStorage.getItem(ACTIVE_BUSINESS_STORAGE_KEY)
  } catch {
    return null
  }
}

function rememberBusinessId(id: string) {
  try {
    window.localStorage.setItem(ACTIVE_BUSINESS_STORAGE_KEY, id)
  } catch {
    // storage blocked: selection still works for this session
  }
}

export function BusinessProvider({ children }: { children: ReactNode }) {
  const tenant = useTenantContext()
  const { data, isLoading, isFetching, isError, error, refetch } =
    useGetMyBusinessesQuery()
  // RTK's `isLoading` stays false while a failed first load is retried. Without a list that
  // is still "loading", not "no business".
  const loading = isLoading || (isFetching && data === undefined)
  const loadError = isError && data === undefined ? error : null
  const businesses = useMemo(() => data ?? [], [data])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const tenantBusinessId =
    (tenant.type === 'BRAND' || tenant.type === 'BUSINESS') && tenant.businessId
      ? tenant.businessId
      : null

  // Derived, not synced through an effect: a tenant subdomain pins its business; otherwise
  // the user's pick, then the remembered/linked one, then the first business.
  const activeBusinessId = useMemo(() => {
    if (tenantBusinessId) return tenantBusinessId
    if (businesses.length === 0) return null
    if (selectedId && businesses.some((b) => b.id === selectedId)) return selectedId
    const preferred = readPreferredBusinessId()
    if (preferred && businesses.some((b) => b.id === preferred)) return preferred
    return businesses[0].id
  }, [tenantBusinessId, businesses, selectedId])

  const activeBusiness = businesses.find((b) => b.id === activeBusinessId) ?? null

  const selectBusiness = (id: string) => {
    if (
      (tenant.type === 'BRAND' || tenant.type === 'BUSINESS') &&
      tenant.businessId &&
      id !== tenant.businessId
    ) {
      const target = businesses.find((b) => b.id === id)
      if (target?.slug && typeof window !== 'undefined') {
        const parts = window.location.host.split('.')
        const root = parts.length > 2 ? parts.slice(1).join('.') : window.location.host
        window.location.href = `${window.location.protocol}//${target.slug}.${root}/dashboard`
        return
      }
    }
    if (businesses.some((b) => b.id === id)) {
      rememberBusinessId(id)
      setSelectedId(id)
    }
  }

  // The details are the freshest copy of the viewer's permissions; the list's copy covers
  // the wait. `currentData`, never `data`: the latter still holds the previous business
  // while a newly picked one loads.
  const { currentData: details } = useGetBusinessQuery(activeBusinessId ?? '', {
    skip: !activeBusinessId,
  })
  const role = details?.viewerRole ?? activeBusiness?.viewerRole ?? null
  const permissions =
    details?.viewerPermissions ?? activeBusiness?.viewerPermissions ?? []

  return (
    <BusinessContext.Provider
      value={{
        business: activeBusiness,
        businesses,
        loading,
        loadError,
        reload: async () => {
          await refetch()
        },
        selectBusiness,
        role,
        permissions,
      }}
    >
      {children}
    </BusinessContext.Provider>
  )
}

export function useBusinessContext() {
  const ctx = useContext(BusinessContext)
  if (!ctx) throw new Error('useBusinessContext must be used within BusinessProvider')
  return ctx
}
