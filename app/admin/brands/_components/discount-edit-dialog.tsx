'use client'

import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'

import {
  validateDiscountForm,
  type DiscountField,
  type DiscountForm,
  type FormErrors,
} from '../_lib/commerce-forms'

/** Edit a discount (`PATCH /admin/discounts/:id`). */
export function DiscountEditDialog({
  open,
  onOpenChange,
  businessName,
  initial,
  saving,
  serverErrors,
  onSubmit,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  businessName: string
  initial: DiscountForm
  saving: boolean
  serverErrors?: FormErrors<DiscountField>
  onSubmit: (form: DiscountForm) => void
}) {
  const [form, setForm] = useState<DiscountForm>(initial)
  const [errors, setErrors] = useState<FormErrors<DiscountField>>({})
  const shown = { ...serverErrors, ...errors }
  const set = (key: DiscountField, value: string) => {
    setForm((f) => ({ ...f, [key]: value }))
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }))
  }
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const next = validateDiscountForm(form)
    setErrors(next)
    if (Object.values(next).some(Boolean)) return
    onSubmit(form)
  }
  return (
    <Dialog open={open} onOpenChange={(o) => (!saving ? onOpenChange(o) : undefined)}>
      <DialogContent size="lg" className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit discount</DialogTitle>
          <DialogDescription>
            {businessName}. Changes show to riders straight away.
          </DialogDescription>
        </DialogHeader>
        <form
          id="discount-form"
          onSubmit={submit}
          noValidate
          className="grid gap-4 sm:grid-cols-2"
        >
          <FormField label="Title" error={shown.title} className="sm:col-span-2">
            <Input value={form.title} onChange={(e) => set('title', e.target.value)} />
          </FormField>
          <FormField
            label="Code"
            optional
            error={shown.code}
            hint="Leave empty for a discount without a code"
          >
            <Input
              autoComplete="off"
              className="font-mono"
              value={form.code}
              onChange={(e) => set('code', e.target.value)}
            />
          </FormField>
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-3">
            <FormField label="Type">
              <Select
                value={form.kind}
                onValueChange={(v) =>
                  setForm((f) => ({ ...f, kind: v as DiscountForm['kind'] }))
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="percent">Percent</SelectItem>
                  <SelectItem value="amount">Amount (₹)</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
            <FormField
              label={form.kind === 'percent' ? 'Percent off' : 'Rupees off'}
              error={shown.value}
            >
              <Input
                inputMode="decimal"
                value={form.value}
                onChange={(e) => set('value', e.target.value)}
              />
            </FormField>
          </div>
          <FormField label="Valid from" error={shown.validFrom}>
            <Input
              type="datetime-local"
              value={form.validFrom}
              onChange={(e) => set('validFrom', e.target.value)}
            />
          </FormField>
          <FormField label="Valid until" error={shown.validUntil}>
            <Input
              type="datetime-local"
              value={form.validUntil}
              onChange={(e) => set('validUntil', e.target.value)}
            />
          </FormField>
          <FormField
            label="Description"
            optional
            error={shown.description}
            className="sm:col-span-2"
          >
            <Textarea
              rows={3}
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
            />
          </FormField>
          <label
            htmlFor="discount-featured"
            className="flex min-h-11 cursor-pointer items-center gap-3 type-body-dense text-text-primary sm:col-span-2"
          >
            <Checkbox
              id="discount-featured"
              checked={form.isFeatured}
              onCheckedChange={(v) => setForm((f) => ({ ...f, isFeatured: v === true }))}
            />
            Feature this discount (it is listed first in the riders’ discounts feed)
          </label>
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
            form="discount-form"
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
