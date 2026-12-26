'use client'

import * as React from 'react'
import * as LabelPrimitive from '@radix-ui/react-label'
import { cva } from 'class-variance-authority'

import { cn } from '@/lib/utils'

/** Field label (01 §4.2): Chakra Petch 600 12px, tracking 0.4px, text-secondary. */
const labelVariants = cva(
  'inline-flex items-center gap-1.5 font-display text-xs leading-4 font-semibold tracking-[0.033em] text-text-secondary peer-disabled:cursor-not-allowed peer-disabled:opacity-60',
)

const Label = React.forwardRef<
  React.ComponentRef<typeof LabelPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof LabelPrimitive.Root>
>(({ className, ...props }, ref) => (
  <LabelPrimitive.Root ref={ref} className={cn(labelVariants(), className)} {...props} />
))
Label.displayName = LabelPrimitive.Root.displayName

export { Label, labelVariants }
