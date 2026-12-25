import * as React from 'react'
import { cva } from 'class-variance-authority'

import { cn } from '@/lib/utils'

/**
 * Inline alert / notice strip. Bare 16px icon in the tone's text colour (never an icon tile).
 * variant: default | info | warning | success | destructive
 */
const alertVariants = cva(
  'relative grid w-full grid-cols-[0_1fr] items-start gap-y-0.5 rounded-lg border px-4 py-3 type-body-dense has-[>svg]:grid-cols-[calc(var(--spacing)*4)_1fr] has-[>svg]:gap-x-3 [&>svg]:size-4 [&>svg]:translate-y-0.5',
  {
    variants: {
      variant: {
        default: 'bg-surface border-border text-text-primary [&>svg]:text-text-secondary',
        info: 'bg-info-soft border-info/25 text-text-primary [&>svg]:text-info-text',
        warning:
          'bg-warning-soft border-warning/25 text-text-primary [&>svg]:text-warning-text',
        success:
          'bg-live-soft border-live/25 text-text-primary [&>svg]:text-success-text',
        destructive:
          'bg-error-soft border-error/25 text-error-text [&>svg]:text-error-text *:data-[slot=alert-description]:text-text-primary',
      },
    },
    defaultVariants: { variant: 'default' },
  },
)

function Alert({
  className,
  variant,
  ...props
}: React.ComponentProps<'div'> & {
  variant?: 'default' | 'info' | 'warning' | 'success' | 'destructive'
}) {
  return (
    <div
      data-slot="alert"
      role="alert"
      className={cn(alertVariants({ variant }), className)}
      {...props}
    />
  )
}

function AlertTitle({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="alert-title"
      className={cn('col-start-2 min-h-4 font-display text-sm font-bold', className)}
      {...props}
    />
  )
}

function AlertDescription({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="alert-description"
      className={cn(
        'col-start-2 grid justify-items-start gap-1 type-body-dense text-text-secondary [&_p]:leading-relaxed',
        className,
      )}
      {...props}
    />
  )
}

export { Alert, AlertTitle, AlertDescription, alertVariants }
