import * as React from 'react'

import { cn } from '@/lib/utils'
import { SceneArt, type SceneArtName } from './scene-art'

/**
 * EmptyState (01 §4.8). Two forms:
 * - scene: pass `art` (one 3D object). Only on full-page / hero empties, never in the admin,
 *   never more than one per screen. Its action buttons get the pill CTA shape automatically,
 *   so pages pass a plain <Button size="sm">.
 * - quiet (default): title + description, optional single 24px line `icon` in text-muted with
 *   NO background disc. Use inside cards, lists, tabs and tables.
 * The CTA must do something real (create the missing thing, clear filters...).
 */
export interface EmptyStateProps {
  title: React.ReactNode
  description?: React.ReactNode
  /** Primary action, e.g. <Button size="sm">Create ride</Button>. */
  action?: React.ReactNode
  /** Secondary action, e.g. a ghost button or link. */
  secondaryAction?: React.ReactNode
  /** 3D scene art (non-admin only). */
  art?: SceneArtName
  artSize?: number
  /** Bare line icon for the quiet form (a Phosphor component). */
  icon?: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>
  /** Render without card chrome (when already inside a card / table cell). */
  bare?: boolean
  className?: string
}

export function EmptyState({
  title,
  description,
  action,
  secondaryAction,
  art,
  artSize,
  icon: Icon,
  bare = false,
  className,
}: EmptyStateProps) {
  return (
    <div
      data-slot="empty-state"
      className={cn(
        'flex flex-col items-center justify-center px-6 py-7 text-center animate-rv-enter motion-reduce:animate-none',
        !bare && 'rounded-lg border border-border bg-surface',
        className,
      )}
    >
      {art ? (
        <SceneArt name={art} size={artSize} className="mb-4" />
      ) : Icon ? (
        <Icon className="mb-3 size-6 text-text-muted" aria-hidden />
      ) : null}
      <h3 className="font-display text-lg leading-6 font-bold text-text-primary">
        {title}
      </h3>
      {description && (
        <p className="mt-1.5 max-w-[340px] type-body-dense text-text-secondary">
          {description}
        </p>
      )}
      {(action || secondaryAction) && (
        <div
          className={cn(
            'mt-[18px] flex flex-wrap items-center justify-center gap-2',
            // Scene empties use the pill CTA (01 §4.8); quiet empties keep the plain button.
            art &&
              '[&>[data-slot=button]]:min-w-[140px] [&>[data-slot=button]]:rounded-full',
          )}
        >
          {action}
          {secondaryAction}
        </div>
      )}
    </div>
  )
}
