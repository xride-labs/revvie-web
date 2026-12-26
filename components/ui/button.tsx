import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva } from 'class-variance-authority'

import { cn } from '@/lib/utils'

/**
 * Button (01 §4.1). Chakra Petch 700 label, sentence case, flat fills: no gradient, no glow,
 * no shadow. One filled primary per view region; destructive confirms use `destructive`
 * inside a ConfirmDialog.
 *
 * Variants: default (primary, filled accent) | secondary | outline | ghost | link |
 *           destructive (solid error fill) | destructive-soft (tinted)
 * Sizes:    xs 44 | sm 44 | default 48 | lg 54 | xl 60 | icon 44 | icon-sm 44 (36 at pointer:fine) | icon-lg 48
 */
const buttonVariants = cva(
  [
    'relative inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap select-none',
    'font-display font-bold tracking-[0.0125em]',
    'transition-[background-color,border-color,color,transform] duration-[160ms] ease-out',
    'active:scale-[0.97] motion-reduce:active:scale-100',
    'disabled:pointer-events-none disabled:opacity-50 aria-busy:opacity-80',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary',
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[18px]",
  ].join(' '),
  {
    variants: {
      variant: {
        default:
          'bg-brand-primary-fill text-text-on-accent hover:bg-brand-primary-pressed focus-visible:outline-text-primary',
        secondary:
          'bg-elevated text-text-primary border border-border hover:bg-surface-light',
        outline:
          'bg-transparent text-text-primary border border-border-light hover:bg-elevated',
        ghost: 'bg-transparent text-brand-primary-text hover:bg-elevated',
        link: 'h-auto min-h-0 px-0 bg-transparent text-brand-primary-text underline-offset-4 hover:underline active:scale-100',
        destructive: 'bg-error-fill text-white hover:brightness-90',
        'destructive-soft':
          'bg-error-soft text-error-text border border-error/25 hover:bg-error-soft/80',
      },
      size: {
        xs: 'min-h-11 px-3 rounded-[10px] text-xs',
        sm: 'min-h-11 px-3.5 rounded-sm text-[13px]',
        default: 'min-h-12 px-[18px] rounded-md text-[15px]',
        lg: 'min-h-[54px] px-[22px] rounded-lg text-base',
        xl: 'min-h-[60px] px-[26px] rounded-[18px] text-lg',
        icon: 'size-11 rounded-md',
        'icon-sm': 'size-11 rounded-sm pointer-fine:size-9',
        'icon-lg': 'size-12 rounded-md',
      },
    },
    compoundVariants: [{ variant: 'link', className: 'min-h-0 px-0' }],
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

export type ButtonVariant =
  | 'default'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'link'
  | 'destructive'
  | 'destructive-soft'
export type ButtonSize =
  'xs' | 'sm' | 'default' | 'lg' | 'xl' | 'icon' | 'icon-sm' | 'icon-lg'

export interface ButtonProps extends React.ComponentProps<'button'> {
  variant?: ButtonVariant
  size?: ButtonSize
  asChild?: boolean
  /** Shows a spinner, sets aria-busy and disables the button. */
  loading?: boolean
  /** Label shown while loading (defaults to the children). */
  loadingText?: React.ReactNode
  /** Stretch to the container width (forms, sheets). */
  fullWidth?: boolean
}

function Spinner() {
  return (
    <span
      aria-hidden
      className="inline-block size-4 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none"
    />
  )
}

function Button({
  className,
  variant = 'default',
  size = 'default',
  asChild = false,
  loading = false,
  loadingText,
  fullWidth = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : 'button'

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      aria-busy={loading || undefined}
      disabled={asChild ? undefined : disabled || loading}
      className={cn(buttonVariants({ variant, size }), fullWidth && 'w-full', className)}
      {...props}
    >
      {loading && !asChild ? (
        <>
          <Spinner />
          {loadingText ?? children}
        </>
      ) : (
        children
      )}
    </Comp>
  )
}

export { Button, buttonVariants }
