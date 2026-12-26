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
  validateCampaignForm,
  type CampaignField,
  type CampaignForm,
  type FormErrors,
} from '../_lib/commerce-forms'

/** Edit an ad campaign (`PATCH /admin/ad-campaigns/:id`). Status changes are separate actions. */
export function CampaignEditDialog({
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
  initial: CampaignForm
  saving: boolean
  serverErrors?: FormErrors<CampaignField>
  onSubmit: (form: CampaignForm) => void
}) {
  const [form, setForm] = useState<CampaignForm>(initial)
  const [errors, setErrors] = useState<FormErrors<CampaignField>>({})
  const shown = { ...serverErrors, ...errors }
  const set = (key: CampaignField, value: string) => {
    setForm((f) => ({ ...f, [key]: value }))
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }))
  }
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const next = validateCampaignForm(form)
    setErrors(next)
    if (Object.values(next).some(Boolean)) return
    onSubmit(form)
  }
  return (
    <Dialog open={open} onOpenChange={(o) => (!saving ? onOpenChange(o) : undefined)}>
      <DialogContent size="lg" className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit campaign</DialogTitle>
          <DialogDescription>
            {businessName}. Changes apply to a running campaign straight away. Pause,
            resume and approval are separate actions.
          </DialogDescription>
        </DialogHeader>
        <form
          id="campaign-form"
          onSubmit={submit}
          noValidate
          className="grid gap-4 sm:grid-cols-2"
        >
          <FormField label="Title" error={shown.title} className="sm:col-span-2">
            <Input value={form.title} onChange={(e) => set('title', e.target.value)} />
          </FormField>
          <FormField label="Button label" error={shown.ctaLabel}>
            <Input
              value={form.ctaLabel}
              onChange={(e) => set('ctaLabel', e.target.value)}
            />
          </FormField>
          <FormField label="Button link" optional error={shown.ctaUrl}>
            <Input
              type="url"
              inputMode="url"
              placeholder="https://"
              value={form.ctaUrl}
              onChange={(e) => set('ctaUrl', e.target.value)}
            />
          </FormField>
          <FormField label="Starts" error={shown.startsAt}>
            <Input
              type="datetime-local"
              value={form.startsAt}
              onChange={(e) => set('startsAt', e.target.value)}
            />
          </FormField>
          <FormField label="Ends" error={shown.endsAt}>
            <Input
              type="datetime-local"
              value={form.endsAt}
              onChange={(e) => set('endsAt', e.target.value)}
            />
          </FormField>
          <FormField label="Budget (₹)" error={shown.budget}>
            <Input
              inputMode="decimal"
              value={form.budget}
              onChange={(e) => set('budget', e.target.value)}
            />
          </FormField>
          <FormField
            label="Impression cap"
            optional
            error={shown.impressionCap}
            hint="Stops serving after this many views"
          >
            <Input
              inputMode="numeric"
              value={form.impressionCap}
              onChange={(e) => set('impressionCap', e.target.value)}
            />
          </FormField>
          <FormField
            label="Review notes"
            optional
            error={shown.reviewNotes}
            hint="Stored on the campaign with the review decision"
            className="sm:col-span-2"
          >
            <Textarea
              rows={3}
              value={form.reviewNotes}
              onChange={(e) => set('reviewNotes', e.target.value)}
            />
          </FormField>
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
            form="campaign-form"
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
