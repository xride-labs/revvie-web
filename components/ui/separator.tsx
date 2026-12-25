'use client'

import * as React from 'react'
import * as SeparatorPrimitive from '@radix-ui/react-separator'

import { cn } from '@/lib/utils'

/** 1px divider. `tone="hairline"` for dividers inside a surface, `border` between surfaces. */
function Separator({
  className,
  orientation = 'horizontal',
  decorative = true,
  tone = 'border',
  ...props
}: React.ComponentProps<typeof SeparatorPrimitive.Root> & {
  tone?: 'border' | 'hairline'
}) {
  return (
    <SeparatorPrimitive.Root
      data-slot="separator"
      decorative={decorative}
      orientation={orientation}
      className={cn(
        tone === 'hairline' ? 'bg-hairline' : 'bg-border',
        'shrink-0 data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full data-[orientation=vertical]:w-px',
        className,
      )}
      {...props}
    />
  )
}

export { Separator }
