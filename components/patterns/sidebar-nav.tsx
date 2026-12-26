'use client'

import Link from 'next/link'
import { ArrowUpRightIcon } from '@phosphor-icons/react'

import { isNavItemActive, type NavGroup, type NavItem } from '@/config/nav/types'
import { cn } from '@/lib/utils'

/**
 * Sidebar navigation shared by the club console, brand portal and admin shells (01 §4.11).
 * Item 44px, radius 14, Phosphor icon 20 + Chakra Petch 600 14px. Inactive text-secondary,
 * hover elevated; active = brand-primary-soft + 15% accent border, filled icon in the accent,
 * label text-primary. Group labels type-label text-muted. No tinted icon tiles.
 */
export function SidebarNav({
  groups,
  pathname,
  canSee,
  onNavigate,
  className,
  'aria-label': ariaLabel = 'Main',
}: {
  groups: NavGroup[]
  pathname: string
  /** Filter for items with `requires`; return false to hide. */
  canSee?: (item: NavItem) => boolean
  /** Called after a link is followed (e.g. close the mobile sheet). */
  onNavigate?: () => void
  className?: string
  'aria-label'?: string
}) {
  return (
    <nav aria-label={ariaLabel} className={cn('flex flex-col gap-5', className)}>
      {groups.map((group, gi) => {
        const items = group.items.filter(
          (i) => !i.requires || (canSee ? canSee(i) : true),
        )
        if (items.length === 0) return null
        return (
          <div key={group.label ?? gi} className="flex flex-col gap-1">
            {group.label && (
              <p className="px-3 pb-1 type-label text-text-muted">{group.label}</p>
            )}
            {items.map((item) => (
              <SidebarNavLink
                key={item.href}
                item={item}
                active={isNavItemActive(item, pathname)}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        )
      })}
    </nav>
  )
}

export function SidebarNavLink({
  item,
  active,
  onNavigate,
}: {
  item: NavItem
  active: boolean
  onNavigate?: () => void
}) {
  const Icon = item.icon
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'group flex min-h-11 items-center gap-3 rounded-md border px-3 font-display text-sm font-semibold transition-colors duration-[160ms]',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary',
        active
          ? 'border-brand-primary/15 bg-brand-primary-soft text-text-primary'
          : 'border-transparent text-text-secondary hover:bg-elevated hover:text-text-primary',
      )}
    >
      <Icon
        size={20}
        weight={active ? 'fill' : 'regular'}
        className={cn('shrink-0', active ? 'text-brand-primary' : 'text-current')}
        aria-hidden
      />
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
      {item.leavesShell && (
        <ArrowUpRightIcon
          size={14}
          className="shrink-0 text-text-muted"
          aria-label="Opens outside the console"
        />
      )}
    </Link>
  )
}
