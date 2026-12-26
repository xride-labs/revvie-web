'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BellIcon } from '@phosphor-icons/react'

import { CountPill } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import { useGetNotificationUnreadCountQuery } from '../api'

/**
 * Header bell for the club console (01 §4.11 header action: 44px, surface + border). The count
 * is the real `/notifications/unread-count`, refreshed every minute while the tab is focused
 * and whenever the window regains focus. No count is shown while loading or on error.
 */
export function NotificationsBell({ className }: { className?: string }) {
  const pathname = usePathname()
  const active = pathname === '/notifications' || pathname.startsWith('/notifications/')
  const { data } = useGetNotificationUnreadCountQuery(undefined, {
    pollingInterval: 60_000,
    skipPollingIfUnfocused: true,
    refetchOnFocus: true,
  })
  const unread = data?.unread ?? 0
  const label =
    unread > 0
      ? `Notifications, ${unread > 99 ? 'more than 99' : unread} unread`
      : 'Notifications'

  return (
    <Button
      asChild
      variant="secondary"
      size="icon"
      className={cn('relative text-text-primary', className)}
    >
      <Link href="/notifications" aria-label={label} aria-current={active ? 'page' : undefined}>
        <BellIcon size={20} weight={active ? 'fill' : 'regular'} aria-hidden />
        {unread > 0 && (
          <CountPill
            count={unread}
            aria-hidden
            className="absolute -top-1.5 -right-1.5 ring-2 ring-canvas"
          />
        )}
      </Link>
    </Button>
  )
}
