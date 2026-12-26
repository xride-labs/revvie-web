import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/lib/utils'

/**
 * Chip (01 §4.7): a real filter or single choice, never decoration. sm 32 / md 36 tall with a
 * 44px hit area. Idle reads as Atkinson 500 secondary ink; selected switches to Chakra 700 on
 * the soft accent.
 *
 * As a <button> it toggles and sets aria-pressed. With `asChild` (e.g. a filter <Link>) the
 * caller marks the current one, usually aria-current="page".
 *
 * When chips sit in a horizontal scroller, give the scroller py-1 or more so the 44px hit
 * area is not clipped.
 */
export const chipVariants = cva(
  [
    'hit-area inline-flex shrink-0 items-center rounded-full border px-3.5 text-[13px] whitespace-nowrap',
    'transition-colors duration-[160ms] ease-out',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary',
    'disabled:pointer-events-none disabled:opacity-50',
  ],
  {
    variants: {
      size: { sm: 'h-8', md: 'h-9' },
      selected: {
        true: 'border-brand-primary bg-brand-primary-soft font-display font-bold text-brand-primary-text',
        false:
          'border-border bg-surface font-sans font-medium text-text-secondary hover:border-border-light hover:text-text-primary',
      },
    },
    defaultVariants: { size: 'md', selected: false },
  },
)

export interface ChipProps
  extends
    Omit<React.ComponentProps<'button'>, 'aria-pressed'>,
    VariantProps<typeof chipVariants> {
  asChild?: boolean
}

export function Chip({
  className,
  size,
  selected = false,
  asChild = false,
  type,
  ...props
}: ChipProps) {
  const classes = cn(chipVariants({ size, selected }), className)
  if (asChild) return <Slot data-slot="chip" className={classes} {...props} />
  return (
    <button
      data-slot="chip"
      type={type ?? 'button'}
      aria-pressed={!!selected}
      className={classes}
      {...props}
    />
  )
}
