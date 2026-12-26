'use client'

import * as React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LockSimpleIcon, StorefrontIcon } from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/patterns'
import { PageSkeleton } from '@/components/loading/page-skeleton'
import { useBusinessContext } from '@/contexts/business-context'
import type { BusinessProfile } from '@/entities/business/model'
import { cn } from '@/lib/utils'

import { canViewBrandRoute, type BrandViewer } from './brand-access'

/** Page container for every brand portal page (same rhythm as the club console). */
export function BrandPage({
  children,
  width = 'default',
  className,
}: {
  children: React.ReactNode
  /** `narrow` for forms and single-column settings, `wide` for split views. */
  width?: 'narrow' | 'default' | 'wide'
  className?: string
}) {
  return (
    <div
      className={cn(
        'mx-auto w-full px-4 py-6 md:px-6 lg:px-8',
        width === 'narrow' && 'max-w-3xl',
        width === 'default' && 'max-w-6xl',
        width === 'wide' && 'max-w-7xl',
        className,
      )}
    >
      {children}
    </div>
  )
}

export interface ActiveBusiness {
  business: BusinessProfile
  businessId: string
  viewer: BrandViewer
}

/**
 * Resolves the active business for a page and handles the three states every brand page
 * shares: loading (shaped skeleton), no business yet (set-up prompt), and no permission
 * for this page (quiet explanation instead of a request that would 403).
 */
export function BrandPageGate({
  children,
  skeletonRows = 3,
}: {
  children: (active: ActiveBusiness) => React.ReactNode
  skeletonRows?: number
}) {
  const pathname = usePathname()
  const { business, loading, permissions, role } = useBusinessContext()

  if (loading) return <PageSkeleton rows={skeletonRows} />

  if (!business) {
    return (
      <BrandPage width="narrow">
        <EmptyState
          icon={StorefrontIcon}
          title="No business selected"
          description="Set up your business to use the brand portal. It takes a couple of minutes."
          action={
            <Button asChild size="sm">
              <Link href="/brand/onboard">Set up a business</Link>
            </Button>
          }
        />
      </BrandPage>
    )
  }

  const viewer: BrandViewer = { permissions, role }
  // Permissions arrive one query after the business list; an empty set while that
  // query is in flight must not flash "no access".
  const permissionsKnown = permissions.length > 0 || role !== null
  if (permissionsKnown && !canViewBrandRoute(pathname, viewer)) {
    return (
      <BrandPage width="narrow">
        <EmptyState
          icon={LockSimpleIcon}
          title="You don't have access to this page"
          description={`Your role at ${business.displayName} doesn't include this area. Ask the business owner to change your role.`}
          action={
            <Button asChild size="sm" variant="secondary">
              <Link href="/brand/dashboard">Back to dashboard</Link>
            </Button>
          }
        />
      </BrandPage>
    )
  }

  return <>{children({ business, businessId: business.id, viewer })}</>
}
