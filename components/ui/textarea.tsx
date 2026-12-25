import * as React from 'react'

import { cn } from '@/lib/utils'
import { fieldBase } from './field-styles'

/** Multiline field (01 §4.2): min-height 96, same recipe as Input. */
function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(fieldBase, 'flex field-sizing-content min-h-24 py-3', className)}
      {...props}
    />
  )
}

export { Textarea }
