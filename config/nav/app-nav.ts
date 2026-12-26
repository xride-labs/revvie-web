import {
  BellIcon,
  CalendarBlankIcon,
  HouseIcon,
  MotorcycleIcon,
  ReceiptIcon,
  SparkleIcon,
  StorefrontIcon,
  UserIcon,
  UsersThreeIcon,
} from '@phosphor-icons/react'

import { isNavItemActive, type NavGroup, type NavItem } from './types'

/**
 * Club console navigation (components/app/app-layout.tsx). Feature tracks add their page here
 * (one line) instead of editing the shell. Order = sidebar order. The first 5 of
 * APP_PRIMARY_NAV also form the mobile-width bottom bar.
 *
 * Notifications: the header bell (features/notifications) carries the unread count; the nav
 * entry below makes the page reachable from the sidebar and titles the header.
 */
export const APP_PRIMARY_NAV: NavItem[] = [
  { label: 'Home', href: '/home', icon: HouseIcon },
  { label: 'Clubs', href: '/clubs', icon: UsersThreeIcon },
  { label: 'Rides', href: '/rides', icon: MotorcycleIcon },
  {
    label: 'Events',
    // The organiser console for events (in the shell). /events stays the public browse page.
    href: '/events/hosting',
    icon: CalendarBlankIcon,
    // Every /events/* page that renders in the shell (create, my-tickets, [id]/manage, [id]/edit).
    match: ['/events'],
  },
  { label: 'Expenses', href: '/expenses', icon: ReceiptIcon },
]

export const APP_SECONDARY_NAV: NavItem[] = [
  // /marketplace (browse) renders in the public layout; /marketplace/create is in the console.
  { label: 'Marketplace', href: '/marketplace', icon: StorefrontIcon, leavesShell: true },
  // /chat is a full-screen route outside the console shell.
  { label: 'Revvie AI', href: '/chat', icon: SparkleIcon, leavesShell: true },
  { label: 'Profile', href: '/profile', icon: UserIcon },
  { label: 'Notifications', href: '/notifications', icon: BellIcon },
]

export const APP_NAV_GROUPS: NavGroup[] = [
  { items: APP_PRIMARY_NAV },
  { label: 'More', items: APP_SECONDARY_NAV },
]

/** Create shortcuts shown in the sidebar footer / header menu. Each must be a real route. */
export const APP_CREATE_ACTIONS: { label: string; href: string }[] = [
  { label: 'Create ride', href: '/rides/create' },
  { label: 'Create event', href: '/events/create' },
  { label: 'New listing', href: '/marketplace/create' },
  { label: 'Create club', href: '/clubs/create' },
]

/** Title shown in the console header for the current route. */
export function appRouteTitle(pathname: string): string {
  const all = [...APP_PRIMARY_NAV, ...APP_SECONDARY_NAV]
  const hit = all.find((i) => isNavItemActive(i, pathname))
  if (hit) return hit.label
  if (pathname.startsWith('/business')) return 'Business'
  return 'Revvie'
}
