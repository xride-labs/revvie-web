import * as React from 'react'

import { cn } from '@/lib/utils'
import { fieldBase } from './field-styles'

/** Text input (01 §4.2). Pair with <Label> above and <FieldMessage> below (see form-field.tsx). */
function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        fieldBase,
        'min-h-12 py-2.5',
        'file:mr-3 file:inline-flex file:h-8 file:rounded-[10px] file:border-0 file:bg-surface-light file:px-3 file:font-display file:text-xs file:font-bold file:text-text-primary',
        className,
      )}
      {...props}
    />
  )
}

export { Input }
