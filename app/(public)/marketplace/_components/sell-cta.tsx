'use client'

import Link from 'next/link'
import { PlusIcon } from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import { useAuth } from '@/lib/use-auth'

import { sellHrefFor } from '../_lib/sell-href'

/**
 * "List an item" for people who can sell from the web (club managers, brand teams).
 * Nothing renders for visitors or plain riders: riders list from the mobile app.
 */
export function SellCta() {
  const { user, isPending } = useAuth()
  const href = isPending ? null : sellHrefFor(user?.roles)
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
