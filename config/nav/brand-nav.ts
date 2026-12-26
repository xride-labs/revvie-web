import {
  ChartBarIcon,
  ChatCircleIcon,
  CreditCardIcon,
  GearSixIcon,
  MegaphoneIcon,
  PackageIcon,
  ShoppingCartIcon,
  SparkleIcon,
  SquaresFourIcon,
  TicketIcon,
  UsersThreeIcon,
  WrenchIcon,
} from '@phosphor-icons/react'

import type { NavGroup, NavItem } from './types'

/**
 * Brand portal navigation (components/brand/brand-portal-layout.tsx). Brand tracks add pages
 * here, not in the shell.
 */
export const BRAND_NAV: NavItem[] = [
  { label: 'Dashboard', href: '/brand/dashboard', icon: SquaresFourIcon },
  { label: 'Messages', href: '/brand/messages', icon: ChatCircleIcon },
  { label: 'Products', href: '/brand/products', icon: PackageIcon },
  { label: 'Services', href: '/brand/services', icon: WrenchIcon },
  { label: 'Marketplace', href: '/brand/marketplace', icon: ShoppingCartIcon },
  { label: 'Campaigns', href: '/brand/campaigns', icon: MegaphoneIcon },
  { label: 'Discounts', href: '/brand/discounts', icon: TicketIcon },
  { label: 'Analytics', href: '/brand/analytics', icon: ChartBarIcon },
  { label: 'Team', href: '/brand/team', icon: UsersThreeIcon },
  { label: 'Billing', href: '/brand/billing', icon: CreditCardIcon },
  { label: 'Settings', href: '/brand/settings', icon: GearSixIcon },
]

/** Revvie AI is a full-screen console route outside the brand shell (app/chat). */
const REVVIE_AI_NAV: NavItem = {
  label: 'Revvie AI',
  href: '/chat',
  icon: SparkleIcon,
  leavesShell: true,
}

export const BRAND_NAV_GROUPS: NavGroup[] = [
  { items: BRAND_NAV.slice(0, 2) },
  { label: 'Catalogue', items: BRAND_NAV.slice(2, 5) },
  { label: 'Growth', items: BRAND_NAV.slice(5, 8) },
  { label: 'Account', items: BRAND_NAV.slice(8) },
]

/**
 * Sidebar order personalised by the business's primary category: Dashboard first, Settings
 * last, the category's most-used pages in between. Labels must match BRAND_NAV.
 */
const CATEGORY_NAV_ORDER: Record<string, string[]> = {
  BRAND: [
    'Products',
    'Marketplace',
    'Campaigns',
    'Discounts',
    'Analytics',
    'Messages',
    'Services',
    'Team',
    'Billing',
  ],
  GEAR_SELLER: [
    'Products',
    'Marketplace',
    'Campaigns',
    'Discounts',
    'Analytics',
    'Messages',
    'Services',
    'Team',
    'Billing',
  ],
  HELMET_SELLER: [
    'Products',
    'Marketplace',
    'Campaigns',
    'Discounts',
    'Analytics',
    'Messages',
    'Services',
    'Team',
    'Billing',
  ],
  PARTS_SELLER: [
    'Products',
    'Marketplace',
    'Campaigns',
    'Discounts',
    'Analytics',
    'Messages',
    'Services',
    'Team',
    'Billing',
  ],
  MARKETPLACE_SELLER: [
    'Marketplace',
    'Products',
    'Campaigns',
    'Discounts',
    'Analytics',
    'Messages',
    'Services',
    'Team',
    'Billing',
  ],
  SERVICE_STORE: [
    'Services',
    'Messages',
    'Campaigns',
    'Analytics',
    'Products',
    'Discounts',
    'Team',
    'Billing',
  ],
  MECHANIC: [
    'Services',
    'Messages',
    'Campaigns',
    'Analytics',
    'Products',
    'Discounts',
    'Team',
    'Billing',
  ],
  CONSULTATION: [
    'Services',
    'Messages',
    'Analytics',
    'Campaigns',
    'Products',
    'Discounts',
    'Team',
    'Billing',
  ],
  CLUB: [
    'Messages',
    'Products',
    'Services',
    'Campaigns',
    'Analytics',
    'Discounts',
    'Team',
    'Billing',
  ],
}

export const BRAND_CATEGORY_LABEL: Record<string, string> = {
  BRAND: 'Brand',
  GEAR_SELLER: 'Gear seller',
  HELMET_SELLER: 'Helmet seller',
  PARTS_SELLER: 'Parts seller',
  MARKETPLACE_SELLER: 'Marketplace seller',
  SERVICE_STORE: 'Service store',
  MECHANIC: 'Mechanic',
  CONSULTATION: 'Consultation',
  CLUB: 'Club',
}

export function getBrandNavGroups(categories: readonly string[] | undefined): NavGroup[] {
  const primary = categories?.[0] ?? 'BRAND'
  const order = CATEGORY_NAV_ORDER[primary] ?? CATEGORY_NAV_ORDER.BRAND
  const byLabel = new Map(BRAND_NAV.map((n) => [n.label, n]))
  const middle = order.map((l) => byLabel.get(l)).filter((n): n is NavItem => !!n)
  return [
    { items: [byLabel.get('Dashboard')!, ...middle.slice(0, 4)] },
    {
      label: 'More',
      items: [...middle.slice(4), REVVIE_AI_NAV, byLabel.get('Settings')!],
    },
  ]
}

/** Header title for the current brand route. */
export function brandRouteTitle(pathname: string): string {
  const hit = BRAND_NAV.find(
    (i) => pathname === i.href || pathname.startsWith(`${i.href}/`),
  )
  return hit?.label ?? 'Brand portal'
}
