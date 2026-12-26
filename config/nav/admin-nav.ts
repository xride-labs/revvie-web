import {
  BellIcon,
  CalendarDotsIcon,
  CheckSquareIcon,
  FlagIcon,
  GaugeIcon,
  GearSixIcon,
  LifebuoyIcon,
  LockKeyIcon,
  MotorcycleIcon,
  PaletteIcon,
  PulseIcon,
  ShieldCheckIcon,
  ShoppingCartIcon,
  StorefrontIcon,
  TimerIcon,
  TrayIcon,
  UserGearIcon,
  UsersThreeIcon,
} from '@phosphor-icons/react'

import type { NavGroup, NavItem } from './types'

/**
 * Admin console navigation, consumed by components/admin/admin-layout.tsx (owned by the admin
 * track). Includes Roles (/admin/roles), which used to be guarded but missing from the nav.
 *
 * `requires: 'superAdmin'` mirrors SUPER_ADMIN_ONLY_ROUTES: the shell hides these for
 * CO_ADMIN / MODERATOR and the route guard still enforces it.
 */
export const ADMIN_NAV_GROUPS: NavGroup[] = [
  {
    items: [
      { label: 'Dashboard', href: '/admin', icon: GaugeIcon, exact: true },
      { label: 'Approvals', href: '/admin/approvals', icon: CheckSquareIcon },
      { label: 'Reports', href: '/admin/reports', icon: FlagIcon },
    ],
  },
  {
    label: 'People',
    items: [
      { label: 'Users', href: '/admin/users', icon: UsersThreeIcon },
      { label: 'Team', href: '/admin/team', icon: UserGearIcon },
      { label: 'Roles', href: '/admin/roles', icon: LockKeyIcon, requires: 'superAdmin' },
      { label: 'Recovery', href: '/admin/recovery', icon: LifebuoyIcon },
    ],
  },
  {
    label: 'Content',
    items: [
      { label: 'Clubs', href: '/admin/clubs', icon: ShieldCheckIcon },
      { label: 'Rides', href: '/admin/rides', icon: MotorcycleIcon },
      { label: 'Events', href: '/admin/events', icon: CalendarDotsIcon },
      { label: 'Brands', href: '/admin/brands', icon: StorefrontIcon },
      { label: 'Marketplace', href: '/admin/marketplace', icon: ShoppingCartIcon },
    ],
  },
  {
    label: 'Platform',
    items: [
      { label: 'Notification log', href: '/admin/notifications', icon: BellIcon },
      { label: 'Invite requests', href: '/admin/launch-interest', icon: TrayIcon },
      {
        label: 'Monitoring',
        href: '/admin/monitoring',
        icon: PulseIcon,
        requires: 'superAdmin',
      },
      {
        label: 'Background jobs',
        href: '/admin/jobs',
        icon: TimerIcon,
        requires: 'superAdmin',
      },
      {
        label: 'Branding',
        href: '/admin/branding',
        icon: PaletteIcon,
        requires: 'superAdmin',
      },
      {
        label: 'Settings',
        href: '/admin/settings',
        icon: GearSixIcon,
        requires: 'superAdmin',
      },
    ],
  },
]

export const ADMIN_NAV: NavItem[] = ADMIN_NAV_GROUPS.flatMap((g) => g.items)

/** Routes only SUPER_ADMIN / ADMIN may open (keep in sync with the admin layout guard). */
export const ADMIN_SUPER_ONLY_ROUTES = ADMIN_NAV.filter(
  (i) => i.requires === 'superAdmin',
).map((i) => i.href)
