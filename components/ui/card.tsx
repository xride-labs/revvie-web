import * as React from 'react'
import { cva } from 'class-variance-authority'

import { cn } from '@/lib/utils'

/**
 * Card (01 §4.3): surface + 1px border + radius 16, no shadow. Never put a card inside a
 * card; separate rows inside a card with hairlines (`divide-hairline`) or `bg-elevated`
 * blocks without borders.
 *
 * variant: default | elevated (one floating summary, not grids) | outline | flat (no chrome)
 * padding: none | sm 12 | md 16 (default) | lg 20
 * interactive: hover border + press scale, for cards that are themselves a link/button
 */
const cardVariants = cva('text-card-foreground flex flex-col gap-3 rounded-lg', {
  variants: {
    variant: {
      default: 'bg-surface border border-border',
      elevated: 'bg-elevated shadow-card',
      outline: 'bg-transparent border border-border-light',
      flat: 'bg-transparent',
    },
    padding: {
      none: 'p-0',
      sm: 'p-3',
      md: 'p-4',
      lg: 'p-5',
    },
    interactive: {
      true: 'transition-[border-color,transform] duration-[160ms] hover:border-border-light active:scale-[0.98] motion-reduce:active:scale-100',
      false: '',
    },
  },
  defaultVariants: { variant: 'default', padding: 'md', interactive: false },
})

export interface CardProps extends React.ComponentProps<'div'> {
  variant?: 'default' | 'elevated' | 'outline' | 'flat'
  padding?: 'none' | 'sm' | 'md' | 'lg'
  interactive?: boolean
}

function Card({ className, variant, padding, interactive, ...props }: CardProps) {
  return (
    <div
      data-slot="card"
      className={cn(cardVariants({ variant, padding, interactive }), className)}
      {...props}
    />
  )
}

function CardHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        '@container/card-header grid auto-rows-min grid-rows-[auto_auto] items-start gap-1 has-data-[slot=card-action]:grid-cols-[1fr_auto] [.border-b]:border-hairline [.border-b]:pb-3',
        className,
      )}
      {...props}
    />
  )
}

function CardTitle({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-title"
      className={cn(
        'font-display text-base leading-snug font-semibold text-text-primary',
        className,
      )}
      {...props}
    />
  )
}

function CardDescription({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-description"
      className={cn('type-body-dense text-text-secondary', className)}
      {...props}
    />
  )
}

function CardAction({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-action"
      className={cn(
        'col-start-2 row-span-2 row-start-1 self-start justify-self-end',
        className,
      )}
      {...props}
    />
  )
}

function CardContent({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="card-content" className={cn(className)} {...props} />
}

function CardFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-footer"
      className={cn(
        'flex items-center gap-2 [.border-t]:border-hairline [.border-t]:pt-3',
        className,
      )}
      {...props}
    />
  )
}

export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardAction,
  CardDescription,
  CardContent,
  cardVariants,
}
