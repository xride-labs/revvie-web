'use client'

import * as React from 'react'
import * as ProgressPrimitive from '@radix-ui/react-progress'

import { cn } from '@/lib/utils'

/** Linear progress: elevated track, accent fill, 900ms data transition. Value 0-100. */
function Progress({
  className,
  value,
  ...props
}: React.ComponentProps<typeof ProgressPrimitive.Root>) {
  return (
    <ProgressPrimitive.Root
      data-slot="progress"
      className={cn(
        'relative h-2 w-full overflow-hidden rounded-full bg-elevated',
        className,
      )}
      value={value}
      {...props}
    >
      <ProgressPrimitive.Indicator
        data-slot="progress-indicator"
        className="h-full w-full flex-1 rounded-full bg-brand-primary transition-transform duration-[900ms] ease-out"
        style={{
          transform: `translateX(-${100 - Math.max(0, Math.min(100, value || 0))}%)`,
        }}
      />
    </ProgressPrimitive.Root>
  )
}

export { Progress }
