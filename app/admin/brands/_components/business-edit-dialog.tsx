'use client'

import { useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'

import {
  validateBusinessForm,
  type BusinessField,
  type BusinessForm,
  type FormErrors,
} from '../_lib/commerce-forms'

/** Edit a business profile's public details (`PATCH /admin/businesses/:id`). */
export function BusinessEditDialog({
  open,
  onOpenChange,
  initial,
  saving,
  serverErrors,
  onSubmit,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  initial: BusinessForm
  saving: boolean
  serverErrors?: FormErrors<BusinessField>
  onSubmit: (form: BusinessForm) => void
}) {
  const [form, setForm] = useState<BusinessForm>(initial)
  const [errors, setErrors] = useState<FormErrors<BusinessField>>({})
  const shown = { ...serverErrors, ...errors }
  const set = (key: BusinessField, value: string) => {
    setForm((f) => ({ ...f, [key]: value }))
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }))
  }
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const next = validateBusinessForm(form)
    setErrors(next)
    if (Object.values(next).some(Boolean)) return
    onSubmit(form)
  }
  const text = (
    key: BusinessField,
    label: string,
    props: React.ComponentProps<typeof Input> = {},
  ) => (
    <FormField label={label} optional={key !== 'displayName'} error={shown[key]}>
      <Input value={form[key]} onChange={(e) => set(key, e.target.value)} {...props} />
    </FormField>
  )
  return (
    <Dialog open={open} onOpenChange={(o) => (!saving ? onOpenChange(o) : undefined)}>
      <DialogContent size="lg" className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit business details</DialogTitle>
          <DialogDescription>
            Changes show on the public business page straight away. Verification is
            changed with Approve or Reject, not here.
          </DialogDescription>
        </DialogHeader>
        <form
          id="business-form"
          onSubmit={submit}
          noValidate
          className="grid gap-4 sm:grid-cols-2"
        >
          <div className="sm:col-span-2">{text('displayName', 'Name')}</div>
          <div className="sm:col-span-2">{text('tagline', 'Tagline')}</div>
          <FormField
            label="Description"
            optional
            error={shown.description}
            className="sm:col-span-2"
          >
            <Textarea
              rows={4}
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
            />
          </FormField>
          {text('email', 'Contact email', { type: 'email', autoComplete: 'off' })}
          {text('phone', 'Phone', { type: 'tel' })}
          <div className="sm:col-span-2">
            {text('websiteUrl', 'Website', { inputMode: 'url' })}
          </div>
          {text('city', 'City')}
          {text('region', 'State or region')}
          {text('country', 'Country')}
        </form>
        <DialogFooter>
          <Button
            variant="secondary"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="business-form"
            loading={saving}
            loadingText="Saving"
          >
            Save changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
