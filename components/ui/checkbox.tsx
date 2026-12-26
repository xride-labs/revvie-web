'use client'

import * as React from 'react'
import * as CheckboxPrimitive from '@radix-ui/react-checkbox'
import { CheckIcon, MinusIcon } from '@phosphor-icons/react'

import { cn } from '@/lib/utils'

/**
 * Checkbox: 20px box (hit area extended to 44px), elevated fill, checked = accent fill with
 * text-on-accent tick. Supports `checked="indeterminate"` for table select-all.
 */
function Checkbox({
  className,
  ...props
}: React.ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        'peer hit-area size-5 shrink-0 rounded-[6px] border border-border-light bg-elevated transition-colors outline-none',
        'data-[state=checked]:border-brand-primary-fill data-[state=checked]:bg-brand-primary-fill data-[state=checked]:text-text-on-accent',
        'data-[state=indeterminate]:border-brand-primary-fill data-[state=indeterminate]:bg-brand-primary-fill data-[state=indeterminate]:text-text-on-accent',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary',
        'aria-invalid:border-error disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className="grid place-content-center text-current transition-none"
      >
        {props.checked === 'indeterminate' ? (
          <MinusIcon className="size-3.5" weight="bold" />
        ) : (
          <CheckIcon className="size-3.5" weight="bold" />
        )}
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}

export { Checkbox }
