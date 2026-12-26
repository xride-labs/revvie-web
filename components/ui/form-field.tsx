import * as React from 'react'

import { cn } from '@/lib/utils'
import { Label } from './label'

/**
 * FormField: label above (7px gap), control, then helper or error text below (5px gap).
 * Wires `id`, `aria-invalid` and `aria-describedby` onto the single child control.
 *
 *   <FormField label="Club name" error={errors.name} hint="Shown on your club page">
 *     <Input value={name} onChange={...} />
 *   </FormField>
 */
export interface FormFieldProps {
  label: React.ReactNode
  /** Error message; turns the control's border red and is announced. */
  error?: React.ReactNode
  /** Helper text shown when there is no error. */
  hint?: React.ReactNode
  /** Appends a muted "(optional)" to the label. */
  optional?: boolean
  id?: string
  className?: string
  children: React.ReactElement<Record<string, unknown>>
}

export function FormField({
  label,
  error,
  hint,
  optional,
  id,
  className,
  children,
}: FormFieldProps) {
  const autoId = React.useId()
  const controlId = id ?? (children.props.id as string | undefined) ?? autoId
  const messageId = `${controlId}-message`
  const message = error ?? hint
  const control = React.cloneElement(children, {
    id: controlId,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': message ? messageId : undefined,
  })
  return (
    <div data-slot="form-field" className={cn('flex flex-col gap-[7px]', className)}>
      <Label htmlFor={controlId}>
        {label}
        {optional && (
          <span className="font-sans font-normal text-text-muted">(optional)</span>
        )}
      </Label>
      {control}
      {message && (
        <FieldMessage id={messageId} error={!!error}>
          {message}
        </FieldMessage>
      )}
    </div>
  )
}

export function FieldMessage({
  error,
  className,
  ...props
}: React.ComponentProps<'p'> & { error?: boolean }) {
  return (
    <p
      data-slot="field-message"
      role={error ? 'alert' : undefined}
      className={cn(
        'type-caption',
        error ? 'text-error-text' : 'text-text-muted',
        className,
      )}
      {...props}
    />
  )
}
