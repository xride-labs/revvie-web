'use client'

import * as React from 'react'

import { Button } from '@/components/ui/button'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import type { ServiceCategory, ServiceListing } from '@/entities/business/model'
import type { CreateServiceInput } from '@/features/business/schemas'

export const SERVICE_CATEGORIES: { value: ServiceCategory; label: string }[] = [
  { value: 'GENERAL_SERVICE', label: 'General service' },
  { value: 'OIL_CHANGE', label: 'Oil change' },
  { value: 'BRAKE_SERVICE', label: 'Brakes' },
  { value: 'TYRE_CHANGE', label: 'Tyres' },
  { value: 'ELECTRICAL', label: 'Electrical' },
  { value: 'SUSPENSION', label: 'Suspension' },
  { value: 'ENGINE_WORK', label: 'Engine work' },
  { value: 'CUSTOM_MODIFICATION', label: 'Custom modification' },
  { value: 'INSPECTION', label: 'Inspection' },
  { value: 'ROADSIDE_ASSISTANCE', label: 'Roadside assistance' },
  { value: 'CONSULTATION', label: 'Consultation' },
]

export const SERVICE_CATEGORY_LABEL = Object.fromEntries(
  SERVICE_CATEGORIES.map((c) => [c.value, c.label]),
) as Record<ServiceCategory, string>

export interface ServiceFormValues {
  title: string
  category: ServiceCategory
  description: string
  priceRange: string
  duration: string
}

export const EMPTY_SERVICE_FORM: ServiceFormValues = {
  title: '',
  category: 'GENERAL_SERVICE',
  description: '',
  priceRange: '',
  duration: '',
}

export function serviceToFormValues(s: ServiceListing): ServiceFormValues {
  return {
    title: s.title,
    category: s.category,
    description: s.description ?? '',
    priceRange: s.priceRange ?? '',
    duration: s.duration ?? '',
  }
}

/** Limits from the backend `createServiceSchema`. */
export function validateServiceForm(v: ServiceFormValues) {
  const e: Partial<Record<keyof ServiceFormValues, string>> = {}
  const t = v.title.trim()
  if (t.length < 2) e.title = 'Enter a name of at least 2 characters.'
  else if (t.length > 120) e.title = 'Keep the name under 120 characters.'
  if (v.description.length > 2000) e.description = 'Keep it under 2000 characters.'
  if (v.priceRange.length > 60) e.priceRange = 'Keep it under 60 characters.'
  if (v.duration.length > 60) e.duration = 'Keep it under 60 characters.'
  return e
}

export function toServicePayload(v: ServiceFormValues): Omit<CreateServiceInput, 'isActive'> {
  return {
    title: v.title.trim(),
    category: v.category,
    description: v.description.trim() || null,
    priceRange: v.priceRange.trim() || null,
    duration: v.duration.trim() || null,
  }
}

export function ServiceForm({
  initialValues,
  submitLabel,
  submitting,
  onSubmit,
  onCancel,
}: {
  initialValues: ServiceFormValues
  submitLabel: string
  submitting: boolean
  onSubmit: (values: ServiceFormValues) => void | Promise<void>
  onCancel?: () => void
}) {
  const [values, setValues] = React.useState(initialValues)
  const [errors, setErrors] = React.useState<Partial<Record<keyof ServiceFormValues, string>>>({})
  const set = (patch: Partial<ServiceFormValues>) => {
    setValues((v) => ({ ...v, ...patch }))
    setErrors((e) => {
      const next = { ...e }
      for (const k of Object.keys(patch)) delete next[k as keyof ServiceFormValues]
      return next
    })
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        const found = validateServiceForm(values)
        setErrors(found)
        if (Object.keys(found).length > 0) {
          document.getElementById(`service-${Object.keys(found)[0]}`)?.focus()
          return
        }
        void onSubmit(values)
      }}
    >
      <FormField label="Service name" error={errors.title}>
        <Input
          id="service-title"
          value={values.title}
          maxLength={120}
          onChange={(e) => set({ title: e.target.value })}
          placeholder="Full service with oil change"
        />
      </FormField>
      <div className="flex flex-col gap-[7px]">
        <Label htmlFor="service-category">Category</Label>
        <Select
          value={values.category}
          onValueChange={(v) => set({ category: v as ServiceCategory })}
        >
          <SelectTrigger id="service-category" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SERVICE_CATEGORIES.map((c) => (
              <SelectItem key={c.value} value={c.value}>
                {c.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <FormField label="Description" optional error={errors.description}>
        <Textarea
          id="service-description"
          rows={3}
          value={values.description}
          onChange={(e) => set({ description: e.target.value })}
          placeholder="What's included and any conditions"
        />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Price range" optional error={errors.priceRange} hint="As riders should read it.">
          <Input
            id="service-priceRange"
            value={values.priceRange}
            maxLength={60}
            onChange={(e) => set({ priceRange: e.target.value })}
            placeholder="₹800–₹1,500"
          />
        </FormField>
        <FormField label="Duration" optional error={errors.duration}>
          <Input
            id="service-duration"
            value={values.duration}
            maxLength={60}
            onChange={(e) => set({ duration: e.target.value })}
            placeholder="2–3 hours"
          />
        </FormField>
      </div>
      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        {onCancel && (
          <Button type="button" variant="secondary" onClick={onCancel} disabled={submitting}>
            Cancel
          </Button>
        )}
        <Button type="submit" loading={submitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}
