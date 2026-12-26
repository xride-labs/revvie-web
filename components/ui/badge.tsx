import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva } from 'class-variance-authority'

import { cn } from '@/lib/utils'

/**
 * Badge (01 §4.6): status, not decoration. At most one or two per item; write metadata as
 * plain text separated by " · " instead.
 *
 * Legacy shadcn variants (`default | secondary | destructive | outline`) keep working and map
 * onto the new tones. New code should pass `tone` (+ optional `appearance`).
 *
 * tone:       brand | live (LIVE / telemetry / success only) | neutral | warning | info | danger
 * appearance: soft (default) | solid | outline
 */
const badgeVariants = cva(
  [
    'inline-flex w-fit shrink-0 items-center justify-center gap-1.5 overflow-hidden whitespace-nowrap',
    'rounded-full border px-2.5 py-1 font-display text-[11px] leading-[15px] font-semibold tabular-nums',
    '[&>svg]:pointer-events-none [&>svg]:size-3',
  ].join(' '),
  {
    variants: {
      tone: {
        brand: '',
        live: '',
        neutral: '',
        warning: '',
        info: '',
        danger: '',
      },
      appearance: {
        soft: '',
        solid: 'border-transparent',
        outline: 'bg-transparent',
      },
      size: {
        md: '',
        sm: 'px-2 py-0.5 leading-[14px] gap-1',
      },
      uppercase: {
        true: 'uppercase tracking-[0.0636em]',
        false: '',
      },
    },
    compoundVariants: [
      // soft
      {
        tone: 'brand',
        appearance: 'soft',
        className:
          'bg-brand-primary-soft border-brand-primary/25 text-brand-primary-text',
      },
      {
        tone: 'live',
        appearance: 'soft',
        className: 'bg-live-soft border-live/25 text-success-text',
      },
      {
        tone: 'neutral',
        appearance: 'soft',
        className: 'bg-elevated border-border text-text-secondary',
      },
      {
        tone: 'warning',
        appearance: 'soft',
        className: 'bg-warning-soft border-warning/25 text-warning-text',
      },
      {
        tone: 'info',
        appearance: 'soft',
        className: 'bg-info-soft border-info/25 text-info-text',
      },
      {
        tone: 'danger',
        appearance: 'soft',
        className: 'bg-error-soft border-error/25 text-error-text',
      },
      // solid
      {
        tone: 'brand',
        appearance: 'solid',
        className: 'bg-brand-primary-fill text-text-on-accent',
      },
      { tone: 'danger', appearance: 'solid', className: 'bg-error-fill text-white' },
      {
        tone: 'live',
        appearance: 'solid',
        className: 'bg-live dark:bg-live light:bg-success-text text-ink-on-signal',
      },
      {
        tone: 'warning',
        appearance: 'solid',
        className: 'bg-warning light:bg-warning-text text-ink-on-signal',
      },
      {
        tone: 'info',
        appearance: 'solid',
        className: 'bg-info light:bg-info-text text-ink-on-signal',
      },
      { tone: 'neutral', appearance: 'solid', className: 'bg-text-primary text-canvas' },
      // outline
      {
        tone: 'brand',
        appearance: 'outline',
        className: 'border-brand-primary text-brand-primary-text',
      },
      { tone: 'live', appearance: 'outline', className: 'border-live text-success-text' },
      {
        tone: 'neutral',
        appearance: 'outline',
        className: 'border-border-light text-text-secondary',
      },
      {
        tone: 'warning',
        appearance: 'outline',
        className: 'border-warning text-warning-text',
      },
      { tone: 'info', appearance: 'outline', className: 'border-info text-info-text' },
      {
        tone: 'danger',
        appearance: 'outline',
        className: 'border-error text-error-text',
      },
    ],
    defaultVariants: {
      tone: 'neutral',
      appearance: 'soft',
      size: 'md',
      uppercase: false,
    },
  },
)

export type BadgeTone = 'brand' | 'live' | 'neutral' | 'warning' | 'info' | 'danger'
type LegacyVariant = 'default' | 'secondary' | 'destructive' | 'outline'

const LEGACY: Record<
  LegacyVariant,
  { tone: BadgeTone; appearance: 'soft' | 'solid' | 'outline' }
> = {
  default: { tone: 'brand', appearance: 'soft' },
  secondary: { tone: 'neutral', appearance: 'soft' },
  destructive: { tone: 'danger', appearance: 'soft' },
  outline: { tone: 'neutral', appearance: 'outline' },
}

export interface BadgeProps extends React.ComponentProps<'span'> {
  /** @deprecated legacy shadcn variant; use `tone` */
  variant?: LegacyVariant
  tone?: BadgeTone
  appearance?: 'soft' | 'solid' | 'outline'
  size?: 'md' | 'sm'
  uppercase?: boolean
  /** Leading status dot in the tone colour. */
  dot?: boolean
  asChild?: boolean
}

const DOT: Record<BadgeTone, string> = {
  brand: 'bg-brand-primary',
  live: 'bg-live',
  neutral: 'bg-text-muted',
  warning: 'bg-warning',
  info: 'bg-info',
  danger: 'bg-error',
}

function Badge({
  className,
  variant,
  tone,
  appearance,
  size,
  uppercase,
  dot,
  asChild = false,
  children,
  ...props
}: BadgeProps) {
  const Comp = asChild ? Slot : 'span'
  const legacy = variant ? LEGACY[variant] : undefined
  const t = tone ?? legacy?.tone ?? 'neutral'
  const a = appearance ?? legacy?.appearance ?? 'soft'

  return (
    <Comp
      data-slot="badge"
      className={cn(
        badgeVariants({ tone: t, appearance: a, size, uppercase }),
        className,
      )}
      {...props}
    >
      {dot && !asChild && (
        <span
          aria-hidden
          className={cn('size-1.5 rounded-full', a === 'solid' ? 'bg-current' : DOT[t])}
        />
      )}
      {children}
    </Comp>
  )
}

/** Count pill (notifications, chip counts): 18px, caps at 99+. */
function CountPill({
  count,
  className,
  ...props
}: { count: number } & React.ComponentProps<'span'>) {
  if (count <= 0) return null
  return (
    <span
      data-slot="count-pill"
      className={cn(
        'inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-[9px] bg-brand-primary-fill px-1 font-display text-[11px] font-bold text-text-on-accent tabular-nums',
        className,
      )}
      {...props}
    >
      {count > 99 ? '99+' : count}
    </span>
  )
}

export { Badge, CountPill, badgeVariants }
