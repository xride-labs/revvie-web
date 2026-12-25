import type { Icon } from '@phosphor-icons/react'

/**
 * Shared nav item shape for every shell. Icons are Phosphor (mobile parity): shells render
 * `weight="regular"` normally and `weight="fill"` when active (01 §4.11).
 */
export interface NavItem {
  /** Visible label, sentence case. */
  label: string
  href: string
  icon: Icon
  /**
   * Extra path prefixes that should also mark this item active (e.g. '/events/my-tickets').
   * The item is active when pathname === href or starts with `${href}/` or any of these.
   */
  match?: string[]
  /** Only render when the predicate is true (role / permission checks happen in the shell). */
  requires?: 'admin' | 'superAdmin' | 'brand' | 'clubManager'
  /** Active only on an exact pathname match (e.g. '/admin', whose children are other items). */
  exact?: boolean
  /** Leaves the current shell (e.g. a public page). Shells may show an external hint. */
  leavesShell?: boolean
}

export interface NavGroup {
  /** Group label rendered with type-label; omit for an unlabelled first group. */
  label?: string
  items: NavItem[]
}

export function isNavItemActive(item: NavItem, pathname: string): boolean {
  if (pathname === item.href) return true
  if (item.exact) return false
  const prefixes = [item.href, ...(item.match ?? [])]
  return prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`))
}
