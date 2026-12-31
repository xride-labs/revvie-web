'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { TenantContext } from '@/core/tenant/types'
import { resolveHostname } from '@/core/tenant/resolve-hostname'

export interface TenantContextValue extends TenantContext {
  isLoading: boolean
}

const defaultConsumerTenant: TenantContext = {
  type: 'CONSUMER',
  isConsumer: true,
  isPlatform: false,
}

const TenantReactContext = createContext<TenantContextValue>({
  ...defaultConsumerTenant,
  isLoading: false,
})

export function TenantProvider({
  children,
  initialTenant,
}: {
  children: ReactNode
  initialTenant?: TenantContext
}) {
  const [tenant, setTenant] = useState<TenantContext>(
    initialTenant ?? defaultConsumerTenant,
  )
  const [isLoading, setIsLoading] = useState(!initialTenant)

  useEffect(() => {
    if (initialTenant) {
      setTenant(initialTenant)
      setIsLoading(false)
      return
    }

    if (typeof window === 'undefined') return

    const host = window.location.host
    const resolved = resolveHostname(host)

    if (resolved.category === 'CONSUMER') {
      setTenant(defaultConsumerTenant)
      setIsLoading(false)
    } else if (resolved.category === 'PLATFORM') {
      setTenant({
        type: 'PLATFORM',
        name: 'Revvie Platform',
        isPlatform: true,
        isConsumer: false,
      })
      setIsLoading(false)
    } else if (resolved.category === 'TENANT' && resolved.subdomain) {
      fetch(`/api/gw/tenant/resolve?slug=${encodeURIComponent(resolved.subdomain)}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((body) => {
          // `{ found, tenant }`; an unknown slug answers 200 with `found: false`.
          if (body?.data?.found) {
            setTenant({ ...body.data.tenant, isPlatform: false, isConsumer: false })
          }
        })
        .catch((err) => {
          console.error('[TenantProvider] Error resolving tenant:', err)
        })
        .finally(() => {
          setIsLoading(false)
        })
    } else {
      setIsLoading(false)
    }
  }, [initialTenant])

  return (
    <TenantReactContext.Provider value={{ ...tenant, isLoading }}>
      {children}
    </TenantReactContext.Provider>
  )
}

export function useTenantContext(): TenantContextValue {
  const ctx = useContext(TenantReactContext)
  return ctx
}
