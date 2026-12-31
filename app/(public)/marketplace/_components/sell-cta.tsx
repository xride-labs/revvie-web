'use client'

import Link from 'next/link'
import { PlusIcon } from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import { isManagerListRole, listRole } from '@/contexts/club-context'
import { useGetMyClubsQuery } from '@/features/clubs/api'
import { useAuth } from '@/lib/use-auth'

import { sellHrefFor } from '../_lib/sell-href'

/**
 * "List an item" for people who can sell from the web (club managers, brand teams).
 * Nothing renders for visitors or plain riders: riders list from the mobile app.
 */
export function SellCta() {
  const { user, isPending } = useAuth()
  const byRole = sellHrefFor(user?.roles)
  // A rider promoted to club admin holds no account-wide role; only their clubs say so.
  const { data } = useGetMyClubsQuery(undefined, { skip: !user || !!byRole })
  const runsClub = !!data?.items.some((c) => isManagerListRole(listRole(c)))
  const href = isPending ? null : (byRole ?? (runsClub ? '/marketplace/create' : null))
  if (!href) return null

  return (
    <Button asChild>
      <Link href={href}>
        <PlusIcon aria-hidden />
        List an item
      </Link>
    </Button>
  )
}
